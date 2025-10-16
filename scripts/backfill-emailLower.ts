import * as mongoose from 'mongoose';
import { UserSchema } from '../src/users/schemas/user.schema';

// Task 1: Backfill emailLower for existing data
async function backfillEmailLower() {
  try {
    // Connect to MongoDB
    const mongoUri =
      process.env.MONGODB_URI || 'mongodb://localhost:27017/nestjs-day6';
    console.log(`Connecting to MongoDB: ${mongoUri}`);

    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Get User model
    const User = mongoose.model('User', UserSchema);

    console.log('\n📋 Starting emailLower backfill...\n');

    // Find all users without emailLower or with mismatched emailLower
    const usersToUpdate = await User.find({
      $or: [
        { emailLower: { $exists: false } },
        { emailLower: null },
        { $expr: { $ne: ['$emailLower', { $toLower: '$email' }] } },
      ],
    }).exec();

    console.log(`Found ${usersToUpdate.length} users to update`);

    if (usersToUpdate.length === 0) {
      console.log('✅ No users need emailLower backfill. All done!');
      return;
    }

    // Update users in batch
    let updated = 0;
    let failed = 0;

    for (const user of usersToUpdate) {
      try {
        const emailLower = user.email.toLowerCase();
        await User.updateOne(
          { _id: user._id },
          { $set: { emailLower } },
        ).exec();
        updated++;
        console.log(
          `✅ Updated user ${user._id}: ${user.email} -> ${emailLower}`,
        );
      } catch (error: any) {
        failed++;
        console.error(
          `❌ Failed to update user ${user._id}: ${error.message}`,
        );
      }
    }

    console.log('\n📊 Backfill Summary:');
    console.log(`   - Total processed: ${usersToUpdate.length}`);
    console.log(`   - Successfully updated: ${updated}`);
    console.log(`   - Failed: ${failed}`);

    console.log('\n✅ Backfill script completed!\n');
  } catch (error) {
    console.error('❌ Error during backfill:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run the script
backfillEmailLower();
