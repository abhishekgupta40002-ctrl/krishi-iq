import type { RunnableConfig } from '@langchain/core/runnables';
import {
  BaseCheckpointSaver,
  type ChannelVersions,
  type Checkpoint,
  type CheckpointListOptions,
  type CheckpointMetadata,
  type CheckpointPendingWrite,
  type CheckpointTuple,
  MemorySaver,
  type PendingWrite,
  WRITES_IDX_MAP,
  compareWritesSortKeys,
  copyCheckpoint,
  getCheckpointId,
  writesSortKey,
} from '@langchain/langgraph-checkpoint';
import { getMongoDb, isMongoConfigured } from '@/lib/mongodb';

interface CheckpointDoc {
  _id: string;
  threadId: string;
  checkpointNs: string;
  checkpointId: string;
  parentCheckpointId?: string;
  serdeType: string;
  checkpointB64: string;
  metadataB64: string;
  metadataPlain?: Record<string, unknown>;
  updatedAt: string;
}

interface WriteDoc {
  _id: string;
  threadId: string;
  checkpointNs: string;
  checkpointId: string;
  taskId: string;
  idx: number;
  channel: string;
  serdeType: string;
  valueB64: string;
  taskPath: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64');
}

function base64ToBytes(b64: string): Uint8Array {
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

/**
 * LangGraph checkpointer backed by the existing MongoDB driver (mongodb v7)
 * with automatic fallback to an in-process MemorySaver for guest/local mode.
 */
export class MongoCheckpointSaver extends BaseCheckpointSaver {
  private readonly fallback = new MemorySaver();
  private indexesEnsured = false;

  private shouldUseMongo(threadId?: string): boolean {
    if (!isMongoConfigured()) return false;
    if (!threadId || threadId.startsWith('guest__')) return false;
    return true;
  }

  private async ensureIndexes() {
    if (this.indexesEnsured) return;
    try {
      const db = await getMongoDb();
      await Promise.all([
        db
          .collection<CheckpointDoc>('langgraph_checkpoints')
          .createIndex({ threadId: 1, checkpointNs: 1, checkpointId: -1 }),
        db
          .collection<WriteDoc>('langgraph_writes')
          .createIndex({ threadId: 1, checkpointNs: 1, checkpointId: 1 }),
      ]);
      this.indexesEnsured = true;
    } catch {
      // Index creation failures should never block checkpoint ops
    }
  }

  private async loadPendingWrites(
    threadId: string,
    checkpointNs: string,
    checkpointId: string
  ): Promise<CheckpointPendingWrite[]> {
    const db = await getMongoDb();
    const docs = await db
      .collection<WriteDoc>('langgraph_writes')
      .find({ threadId, checkpointNs, checkpointId })
      .toArray();

    docs.sort((a, b) =>
      compareWritesSortKeys(
        writesSortKey(a.taskPath ?? '', a.taskId, a.idx),
        writesSortKey(b.taskPath ?? '', b.taskId, b.idx)
      )
    );

    return Promise.all(
      docs.map(async (doc) => [
        doc.taskId,
        doc.channel,
        await this.serde.loadsTyped(doc.serdeType || 'json', base64ToBytes(doc.valueB64)),
      ])
    );
  }

  async getTuple(config: RunnableConfig): Promise<CheckpointTuple | undefined> {
    const threadId = config.configurable?.thread_id as string | undefined;
    const checkpointNs = (config.configurable?.checkpoint_ns as string | undefined) ?? '';
    const checkpointId = getCheckpointId(config);

    if (!this.shouldUseMongo(threadId) || !threadId) {
      return this.fallback.getTuple(config);
    }

    try {
      const db = await getMongoDb();
      const col = db.collection<CheckpointDoc>('langgraph_checkpoints');
      const doc = checkpointId
        ? await col.findOne({ threadId, checkpointNs, checkpointId })
        : await col.findOne(
            { threadId, checkpointNs },
            { sort: { checkpointId: -1 } }
          );

      if (!doc) {
        return this.fallback.getTuple(config);
      }

      const [checkpoint, metadata, pendingWrites] = await Promise.all([
        this.serde.loadsTyped(
          doc.serdeType || 'json',
          base64ToBytes(doc.checkpointB64)
        ) as Promise<Checkpoint>,
        this.serde.loadsTyped(
          doc.serdeType || 'json',
          base64ToBytes(doc.metadataB64)
        ) as Promise<CheckpointMetadata>,
        this.loadPendingWrites(threadId, checkpointNs, doc.checkpointId),
      ]);

      const tuple: CheckpointTuple = {
        config: {
          configurable: {
            thread_id: threadId,
            checkpoint_ns: checkpointNs,
            checkpoint_id: doc.checkpointId,
          },
        },
        checkpoint,
        metadata,
        pendingWrites,
      };

      if (doc.parentCheckpointId) {
        tuple.parentConfig = {
          configurable: {
            thread_id: threadId,
            checkpoint_ns: checkpointNs,
            checkpoint_id: doc.parentCheckpointId,
          },
        };
      }

      return tuple;
    } catch {
      return this.fallback.getTuple(config);
    }
  }

  async *list(
    config: RunnableConfig,
    options?: CheckpointListOptions
  ): AsyncGenerator<CheckpointTuple> {
    const threadId = config.configurable?.thread_id as string | undefined;
    if (!this.shouldUseMongo(threadId)) {
      yield* this.fallback.list(config, options);
      return;
    }

    try {
      const db = await getMongoDb();
      const query: Record<string, unknown> = {};
      if (threadId) query.threadId = threadId;
      if (config.configurable?.checkpoint_ns !== undefined) {
        query.checkpointNs = config.configurable.checkpoint_ns;
      }
      if (config.configurable?.checkpoint_id) {
        query.checkpointId = config.configurable.checkpoint_id;
      }
      if (options?.before?.configurable?.checkpoint_id) {
        query.checkpointId = { $lt: options.before.configurable.checkpoint_id };
      }

      const cursor = db
        .collection<CheckpointDoc>('langgraph_checkpoints')
        .find(query)
        .sort({ checkpointId: -1 });

      if (options?.limit && options.limit > 0) {
        cursor.limit(options.limit);
      }

      const docs = await cursor.toArray();
      for (const doc of docs) {
        const metadata = (await this.serde.loadsTyped(
          doc.serdeType || 'json',
          base64ToBytes(doc.metadataB64)
        )) as CheckpointMetadata;

        if (
          options?.filter &&
          !Object.entries(options.filter).every(
            ([k, v]) => (metadata as Record<string, unknown>)[k] === v
          )
        ) {
          continue;
        }

        const [checkpoint, pendingWrites] = await Promise.all([
          this.serde.loadsTyped(
            doc.serdeType || 'json',
            base64ToBytes(doc.checkpointB64)
          ) as Promise<Checkpoint>,
          this.loadPendingWrites(doc.threadId, doc.checkpointNs, doc.checkpointId),
        ]);

        const tuple: CheckpointTuple = {
          config: {
            configurable: {
              thread_id: doc.threadId,
              checkpoint_ns: doc.checkpointNs,
              checkpoint_id: doc.checkpointId,
            },
          },
          checkpoint,
          metadata,
          pendingWrites,
        };
        if (doc.parentCheckpointId) {
          tuple.parentConfig = {
            configurable: {
              thread_id: doc.threadId,
              checkpoint_ns: doc.checkpointNs,
              checkpoint_id: doc.parentCheckpointId,
            },
          };
        }
        yield tuple;
      }
    } catch {
      yield* this.fallback.list(config, options);
    }
  }

  async put(
    config: RunnableConfig,
    checkpoint: Checkpoint,
    metadata: CheckpointMetadata,
    newVersions: ChannelVersions
  ): Promise<RunnableConfig> {
    void newVersions;
    const threadId = config.configurable?.thread_id as string | undefined;
    const checkpointNs = (config.configurable?.checkpoint_ns as string | undefined) ?? '';

    if (!threadId) {
      throw new Error('Missing thread_id in LangGraph configurable.');
    }

    await this.fallback.put(config, checkpoint, metadata);

    if (this.shouldUseMongo(threadId)) {
      try {
        await this.ensureIndexes();
        const prepared = copyCheckpoint(checkpoint);
        const [[serdeType, serializedCheckpoint], [, serializedMetadata]] = await Promise.all([
          this.serde.dumpsTyped(prepared),
          this.serde.dumpsTyped(metadata),
        ]);

        const db = await getMongoDb();
        await db.collection<CheckpointDoc>('langgraph_checkpoints').updateOne(
          { _id: `${threadId}__${checkpointNs}__${checkpoint.id}` },
          {
            $set: {
              threadId,
              checkpointNs,
              checkpointId: checkpoint.id,
              parentCheckpointId: config.configurable?.checkpoint_id as string | undefined,
              serdeType,
              checkpointB64: bytesToBase64(serializedCheckpoint),
              metadataB64: bytesToBase64(serializedMetadata),
              updatedAt: new Date().toISOString(),
            },
          },
          { upsert: true }
        );
      } catch {
        // Fallback MemorySaver already saved the checkpoint in memory
      }
    }

    return {
      configurable: {
        thread_id: threadId,
        checkpoint_ns: checkpointNs,
        checkpoint_id: checkpoint.id,
      },
    };
  }

  async putWrites(
    config: RunnableConfig,
    writes: PendingWrite[],
    taskId: string,
    taskPath = ''
  ): Promise<void> {
    const threadId = config.configurable?.thread_id as string | undefined;
    const checkpointNs = (config.configurable?.checkpoint_ns as string | undefined) ?? '';
    const checkpointId = config.configurable?.checkpoint_id as string | undefined;

    if (!threadId || !checkpointId) {
      throw new Error('Missing thread_id or checkpoint_id in putWrites.');
    }

    await this.fallback.putWrites(config, writes, taskId, taskPath);

    if (!this.shouldUseMongo(threadId)) return;

    try {
      await this.ensureIndexes();
      const db = await getMongoDb();
      const col = db.collection<WriteDoc>('langgraph_writes');

      await Promise.all(
        writes.map(async ([channel, value], index) => {
          const idx = WRITES_IDX_MAP[channel] ?? index;
          const [serdeType, serializedValue] = await this.serde.dumpsTyped(value);
          const docId = `${threadId}__${checkpointNs}__${checkpointId}__${taskId}__${idx}`;
          await col.updateOne(
            { _id: docId },
            {
              $setOnInsert: {
                threadId,
                checkpointNs,
                checkpointId,
                taskId,
                idx,
                channel,
                serdeType,
                valueB64: bytesToBase64(serializedValue),
                taskPath,
              },
            },
            { upsert: true }
          );
        })
      );
    } catch {
      // Fallback MemorySaver already stored pending writes
    }
  }

  async deleteThread(threadId: string): Promise<void> {
    await this.fallback.deleteThread(threadId);
    if (!this.shouldUseMongo(threadId)) return;

    try {
      const db = await getMongoDb();
      await Promise.all([
        db.collection<CheckpointDoc>('langgraph_checkpoints').deleteMany({ threadId }),
        db.collection<WriteDoc>('langgraph_writes').deleteMany({ threadId }),
      ]);
    } catch {
      // Ignore transient Mongo deletion issues
    }
  }
}

const globalForCheckpointer = globalThis as unknown as {
  _krishiLangGraphCheckpointer?: MongoCheckpointSaver;
};

export function getKrishiCheckpointer(): MongoCheckpointSaver {
  if (!globalForCheckpointer._krishiLangGraphCheckpointer) {
    globalForCheckpointer._krishiLangGraphCheckpointer = new MongoCheckpointSaver();
  }
  return globalForCheckpointer._krishiLangGraphCheckpointer;
}
