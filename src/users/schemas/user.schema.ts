import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  email: string;

  @Prop({ required: true, unique: true })
  emailLower: string;

  @Prop()
  age?: number;

  @Prop()
  phone?: string;

  // Soft-delete fields
  @Prop({ default: false })
  isDeleted: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date;

  @Prop({ default: null })
  deletedBy?: string;

  @Prop({ default: null })
  deleteReason?: string;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Pre-save hook to set emailLower
UserSchema.pre('save', function (next) {
  if (this.isModified('email') || this.isNew) {
    this.emailLower = this.email.toLowerCase();
  }
  next();
});

// Pre-insertMany hook to set emailLower for bulk inserts
UserSchema.pre('insertMany', function (next, docs: any[]) {
  if (docs && docs.length) {
    docs.forEach((doc) => {
      if (doc.email && !doc.emailLower) {
        doc.emailLower = doc.email.toLowerCase();
      }
    });
  }
  next();
});

// Create text index for search (Task 8)
UserSchema.index(
  { name: 'text', email: 'text' },
  { weights: { name: 3, email: 1 } },
);

// Compound index for efficient queries (Task 6)
UserSchema.index({ age: 1, createdAt: -1 });
