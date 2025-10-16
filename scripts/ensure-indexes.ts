import * as mongoose from 'mongoose';
import { UserSchema } from '../src/users/schemas/user.schema';

// Task 6: Global Index Ensure Script
async function ensureIndexes() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/nestjs-day6';
    console.log(`Connecting to MongoDB: ${mongoUri}`);
    
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Get User model
    const User = mongoose.model('User', UserSchema);

    console.log('\n📋 Ensuring indexes...\n');

    // 1. Ensure emailLower unique index
    try {
      await User.collection.createIndex(
        { emailLower: 1 },
        { unique: true, name: 'emailLower_unique' },
      );
      console.log('✅ Index: emailLower (unique)');
    } catch (error: any) {
      if (error.code === 85 || error.message?.includes('already exists')) {
        console.log('ℹ️  Index: emailLower (unique) - already exists');
      } else {
        console.error('❌ Index: emailLower (unique) - failed:', error.message);
      }
    }

    // 2. Ensure text index on name and email
    try {
      await User.collection.createIndex(
        { name: 'text', email: 'text' },
        { 
          weights: { name: 3, email: 1 },
          name: 'name_email_text',
        },
      );
      console.log('✅ Index: text(name, email) with weights');
    } catch (error: any) {
      if (error.code === 85 || error.message?.includes('already exists')) {
        console.log('ℹ️  Index: text(name, email) - already exists');
      } else {
        console.error('❌ Index: text(name, email) - failed:', error.message);
      }
    }

    // 3. Ensure compound index on age and createdAt
    try {
      await User.collection.createIndex(
        { age: 1, createdAt: -1 },
        { name: 'age_createdAt_compound' },
      );
      console.log('✅ Index: { age: 1, createdAt: -1 } (compound)');
    } catch (error: any) {
      if (error.code === 85 || error.message?.includes('already exists')) {
        console.log('ℹ️  Index: { age: 1, createdAt: -1 } - already exists');
      } else {
        console.error('❌ Index: { age: 1, createdAt: -1 } - failed:', error.message);
      }
    }

    // 4. Ensure isDeleted index for soft-delete queries
    try {
      await User.collection.createIndex(
        { isDeleted: 1 },
        { name: 'isDeleted_index' },
      );
      console.log('✅ Index: isDeleted');
    } catch (error: any) {
      if (error.code === 85 || error.message?.includes('already exists')) {
        console.log('ℹ️  Index: isDeleted - already exists');
      } else {
        console.error('❌ Index: isDeleted - failed:', error.message);
      }
    }

    // List all indexes
    console.log('\n📊 Current indexes:');
    const indexes = await User.collection.listIndexes().toArray();
    indexes.forEach((index) => {
      console.log(`   - ${index.name}: ${JSON.stringify(index.key)}`);
    });

    console.log('\n✅ Index ensure script completed successfully!\n');
  } catch (error) {
    console.error('❌ Error ensuring indexes:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run the script
ensureIndexes();
