import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true }
}, { versionKey: false });

export const Equipment = mongoose.model('Equipment', schema);
