import { Role, Condition } from '@prisma/client';
import { hash } from 'bcrypt';
import * as config from '../config/settings.development.json';
// Changed to use the existing PostgreSQL adapter connection.
// Use the shared connection from the src folder.
import { prisma } from '../src/lib/prisma';
async function main() {
  console.log('Seeding the database');
  const password = await hash('changeme', 10);

  // Changed to an awaited loop so users finish seeding before continuing.
  for (const account of config.defaultAccounts) {
    const role = account.role as Role || Role.USER;
    console.log(`  Creating user: ${account.email} with role: ${role}`);
    await prisma.user.upsert({
      where: { email: account.email },
      update: {
        password,
      },
      create: {
        email: account.email,
        password,
        role,
      },
    });
    // console.log(`  Created user: ${user.email} with role: ${user.role}`);
  }

  for (const data of config.defaultData) {
    const condition = data.condition as Condition || Condition.good;
    console.log(`  Adding stuff: ${JSON.stringify(data)}`);
    await prisma.stuff.upsert({
      where: { id: config.defaultData.indexOf(data) + 1 },
      update: {},
      create: {
        name: data.name,
        quantity: data.quantity,
        owner: data.owner,
        condition,
      },
    });
  }

  // Added sample restroom locations for development and testing.
  const sampleBathrooms = [
    { building: 'Hamilton Library', floor: '3', roomNumber: '303A' },
    { building: 'Hamilton Library', floor: '3', roomNumber: '303B' },
    { building: 'Holmes Hall', floor: '2', roomNumber: '221' },
    { building: 'Holmes Hall', floor: '2', roomNumber: '271' },
    { building: 'Miller Hall', floor: '1', roomNumber: '104C' },
    { building: 'Architecture', floor: '3', roomNumber: '315' },
    { building: 'POST', floor: '5', roomNumber: '539' },
  ];

  for (const bathroom of sampleBathrooms) {
    // Added a lookup to avoid duplicating matching records on sequential seed runs.
    const existingBathroom = await prisma.bathroom.findFirst({
      where: {
        building: bathroom.building,
        floor: bathroom.floor,
        roomNumber: bathroom.roomNumber,
      },
    });

    if (existingBathroom) {
      console.log(
        `  Skipping existing bathroom: ${bathroom.building} ${bathroom.roomNumber}`,
      );
      continue;
    }

    // Added sample records; unverified details are identified in the notes.
    await prisma.bathroom.create({
      data: {
        ...bathroom,
        closingTime: null,
        type: 'Unknown',
        amenities: [],
        notes:
          'Development sample. Hours, restroom type, stall count, accessibility, and amenities require verification. Default stall count and accessibility values are placeholders.',
      },
    });

    console.log(
      `  Added bathroom: ${bathroom.building} ${bathroom.roomNumber}`,
    );
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });