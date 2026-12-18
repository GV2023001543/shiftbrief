// Seeds demo data for local development: 2 users, 5 incidents,
// 3 runbooks and 2 shift handovers.
//
// Safe to re-run: existing records are matched by email / title / summary
// and reused, so running it twice does not create duplicates or crash on
// the unique email index. Nothing is deleted.
//
// Usage (from the server/ folder): npm run seed
const path = require('path');
const mongoose = require('mongoose');

// Load server/.env even if the script is started from the repo root.
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('./config/db');
const User = require('./models/User');
const Incident = require('./models/Incident');
const Runbook = require('./models/Runbook');
const Handover = require('./models/Handover');

// Demo logins. Passwords default to the README demo values for local development;
// set SEED_ENGINEER_PASSWORD / SEED_ADMIN_PASSWORD in the environment when
// seeding a deployed database, so the public demo password is not live.
const ENGINEER = {
  name: 'Demo Engineer',
  email: 'engineer@shiftbrief.local',
  password: process.env.SEED_ENGINEER_PASSWORD || 'password123',
  role: 'engineer',
};
const ADMIN = {
  name: 'Vishnu',
  email: 'vishnu@shiftbrief.local',
  password: process.env.SEED_ADMIN_PASSWORD || 'Password123',
  role: 'admin',
};

// Find a user by email, or create one. Creating through the model means
// the pre-save hook hashes the password; existing users are left untouched,
// so re-running never resets a password someone changed.
async function findOrCreateUser(data) {
  const existing = await User.findOne({ email: data.email });
  if (existing) {
    console.log(`User already exists, keeping: ${data.email}`);
    return existing;
  }
  const user = await User.create(data);
  console.log(`Created user: ${data.email} (${data.role})`);
  return user;
}

// Same idea for incidents/runbooks: title is the natural key for demo data.
async function findOrCreateByTitle(Model, data) {
  const existing = await Model.findOne({ title: data.title });
  if (existing) {
    console.log(`Already exists, keeping: ${data.title}`);
    return existing;
  }
  const doc = await Model.create(data);
  console.log(`Created: ${data.title}`);
  return doc;
}

async function seed() {
  await connectDB();

  const engineer = await findOrCreateUser(ENGINEER);
  const admin = await findOrCreateUser(ADMIN);

  const incidents = [];
  incidents.push(
    await findOrCreateByTitle(Incident, {
      title: 'Payment API returning 502 errors',
      description:
        'Checkout requests are failing with 502s from the payment gateway since the last deploy. Roughly 1 in 5 payment attempts is affected.',
      service: 'payment-api',
      severity: 'Critical',
      status: 'Investigating',
      nextAction: 'Check gateway timeout settings and roll back if error rate stays above 5%.',
      reportedBy: engineer._id,
      assignedTo: engineer._id,
      troubleshootingLog: [
        {
          note: 'Checked gateway logs: upstream connections timing out after 30s.',
          actionTaken: 'Increased connection pool size, monitoring error rate.',
          addedBy: engineer._id,
        },
      ],
    })
  );
  incidents.push(
    await findOrCreateByTitle(Incident, {
      title: 'Database connection pool exhaustion',
      description:
        'API latency spiked during peak traffic. Logs show "too many clients" errors from PostgreSQL.',
      service: 'core-api',
      severity: 'High',
      status: 'Monitoring',
      nextAction: 'Watch pool usage during tomorrow peak; consider PgBouncer if it repeats.',
      reportedBy: admin._id,
      assignedTo: engineer._id,
      troubleshootingLog: [
        {
          note: 'Pool size raised from 10 to 25 and idle timeout lowered.',
          actionTaken: 'Restarted API instances to apply the new pool settings.',
          addedBy: admin._id,
        },
      ],
    })
  );
  incidents.push(
    await findOrCreateByTitle(Incident, {
      title: 'Login page slow on mobile',
      description:
        'Mobile users report the login page takes 6-8 seconds to become interactive on 4G.',
      service: 'web-client',
      severity: 'Medium',
      status: 'Open',
      nextAction: 'Profile the login bundle and lazy-load the analytics script.',
      reportedBy: engineer._id,
      assignedTo: null,
    })
  );
  incidents.push(
    await findOrCreateByTitle(Incident, {
      title: 'Email notifications delayed by 15 minutes',
      description:
        'Password reset and alert emails are arriving late. Queue depth is growing during business hours.',
      service: 'notification-worker',
      severity: 'Medium',
      status: 'Investigating',
      nextAction: 'Check worker concurrency and SMTP rate limits.',
      reportedBy: engineer._id,
      assignedTo: admin._id,
    })
  );
  incidents.push(
    await findOrCreateByTitle(Incident, {
      title: 'Typo in invoice PDF footer',
      description: 'Company registration number in the invoice footer has two digits swapped.',
      service: 'billing-service',
      severity: 'Low',
      status: 'Resolved',
      nextAction: 'None. Fixed and verified in production.',
      reportedBy: admin._id,
      assignedTo: engineer._id,
      troubleshootingLog: [
        {
          note: 'Corrected the footer template and regenerated a sample invoice to verify.',
          actionTaken: 'Deployed template fix.',
          addedBy: engineer._id,
        },
      ],
    })
  );

  await findOrCreateByTitle(Runbook, {
    title: 'Restart a stuck worker process',
    category: 'Infrastructure',
    service: 'notification-worker',
    summary: 'What to do when a background worker stops processing jobs but the process is still alive.',
    steps: [
      'Check the queue depth and confirm jobs are not being consumed.',
      'Look at the worker logs for the last processed job and any repeated errors.',
      'Restart one worker instance and watch it pick up jobs.',
      'If it stalls again within 10 minutes, capture a thread dump before restarting the rest.',
      'Update the incident with the restart time and observed queue recovery.',
    ],
    createdBy: admin._id,
  });
  await findOrCreateByTitle(Runbook, {
    title: 'Database connection pool exhaustion',
    category: 'Database',
    service: 'core-api',
    summary: 'Steps for "too many clients" errors and pool wait timeouts during traffic peaks.',
    steps: [
      'Check active connections and pool wait queue in the database dashboard.',
      'Identify long-running queries holding connections and note the service responsible.',
      'Raise the pool size one step (for example 10 to 25) and restart one instance first.',
      'Monitor latency and error rate for 15 minutes before rolling to all instances.',
      'Record peak connection count in the incident for capacity planning.',
    ],
    createdBy: engineer._id,
  });
  await findOrCreateByTitle(Runbook, {
    title: 'API 502 error spike after deploy',
    category: 'API',
    service: 'payment-api',
    summary: 'First response when 502s spike right after a release.',
    steps: [
      'Confirm the error rate and which endpoints are affected.',
      'Compare deploy time with the first 502 in the logs.',
      'Check upstream service health and timeout settings.',
      'If errors started with the deploy and exceed 5%, roll back first, debug second.',
      'Post an update in the incident every 30 minutes until resolved.',
    ],
    createdBy: engineer._id,
  });

  // Handovers are matched by summary, same idempotent idea as above.
  const unresolved = incidents.filter((inc) => inc.status !== 'Resolved');
  const handovers = [
    {
      shiftLabel: 'Evening',
      summary:
        'Payment API 502s are the main risk tonight. Pool fix for core-api is holding so far.',
      attemptedFixes: 'Raised payment gateway connection pool; raised DB pool to 25.',
      pendingTasks: 'Monitor payment error rate hourly; roll back payment-api if it exceeds 5%.',
      incidents: unresolved.slice(0, 2).map((inc) => inc._id),
      outgoingEngineer: engineer._id,
      incomingEngineer: null,
      status: 'Pending',
      acknowledgedAt: null,
    },
    {
      shiftLabel: 'Morning',
      summary: 'Quiet shift. Invoice typo fixed and verified; login performance still open.',
      attemptedFixes: 'Deployed invoice template fix and regenerated a sample PDF.',
      pendingTasks: 'Profile login bundle when frontend capacity frees up.',
      incidents: [incidents[2]._id],
      outgoingEngineer: admin._id,
      incomingEngineer: engineer._id,
      status: 'Acknowledged',
      acknowledgedAt: new Date(),
    },
  ];

  for (const data of handovers) {
    const existing = await Handover.findOne({ summary: data.summary });
    if (existing) {
      console.log(`Already exists, keeping handover: ${data.shiftLabel} shift`);
    } else {
      await Handover.create(data);
      console.log(`Created handover: ${data.shiftLabel} shift (${data.status})`);
    }
  }

  console.log('\nSeed complete. Demo logins:');
  console.log(`  Engineer: ${ENGINEER.email} / ${process.env.SEED_ENGINEER_PASSWORD ? '(from SEED_ENGINEER_PASSWORD)' : ENGINEER.password}`);
  console.log(`  Admin:    ${ADMIN.email} / ${process.env.SEED_ADMIN_PASSWORD ? '(from SEED_ADMIN_PASSWORD)' : ADMIN.password}`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
