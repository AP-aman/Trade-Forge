const { connectDB, disconnectDB } = require('../src/config/db');
const { User } = require('../src/models');

const VALID_ROLES = ['admin', 'user'];

const run = async () => {
  const emailArg = process.argv[2];
  const targetRole = (process.argv[3] || 'admin').toLowerCase();

  if (!emailArg || !VALID_ROLES.includes(targetRole)) {
    console.error('Usage: node scripts/setAdmin.js <email> [admin|user]');
    process.exit(1);
  }

  const normalizedEmail = emailArg.trim().toLowerCase();

  try {
    await connectDB();

    const user = await User.findOneAndUpdate(
      { email: normalizedEmail },
      { $set: { role: targetRole } },
      { returnDocument: 'after' }
    );

    if (!user) {
      console.error(`No user found with email: ${normalizedEmail}`);
      process.exitCode = 1;
      return;
    }

    console.log(
      `Updated user ${user.email} (${user._id}) role -> '${user.role}'`
    );
  } finally {
    await disconnectDB();
  }
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
