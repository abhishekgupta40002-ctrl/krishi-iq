import { Db, MongoClient } from 'mongodb';

const globalForMongo = globalThis as unknown as {
  _krishiMongoClientPromise?: Promise<MongoClient>;
};

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI);
}

export async function getMongoDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not configured in environment variables.');
  }

  if (!globalForMongo._krishiMongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });
    globalForMongo._krishiMongoClientPromise = client.connect();
  }

  const client = await globalForMongo._krishiMongoClientPromise;
  return client.db();
}
