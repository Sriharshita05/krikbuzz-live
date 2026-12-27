import mongoose from 'mongoose';

export async function connectDB(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  // Unique indexes enforce our rules, so make sure they exist before serving traffic.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}
