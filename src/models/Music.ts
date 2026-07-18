import mongoose, { Schema, Document } from "mongoose";

export interface IMusic extends Document {
  title: string;
  fileUrl: string;
  filename: string;
  contentType: string;
  size: number;
  isActive: boolean;
  createdAt: Date;
}

const MusicSchema = new Schema<IMusic>(
  {
    title: { type: String, required: true },
    fileUrl: { type: String, required: true },
    filename: { type: String, required: true },
    contentType: { type: String, default: "audio/mpeg" },
    size: { type: Number, default: 0 },
    isActive: { type: Boolean, default: false },
  },
  { timestamps: true }
);

MusicSchema.index({ isActive: 1 });

export const Music =
  (mongoose.models.Music as mongoose.Model<IMusic>) ||
  mongoose.model<IMusic>("Music", MusicSchema);
