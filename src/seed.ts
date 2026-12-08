import { prisma } from './lib/prisma';
import { Prisma, Role, Condition } from '@prisma/client';
import { hash } from 'bcrypt';
import * as config from '../config/settings.development.json';

async function main() {
  console.log('Seeding the database');
  const password = await hash('changeme', 10);

  // Changed to await account creation before continuing.
  for (const account of config.defaultAccounts) {
    const role = account.role as Role || Role.USER;
    console.log(`  Creating user: ${account.email} with role: ${role}`);
    await prisma.user.upsert({
      where: { email: account.email },
      update: {},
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

  // Added sample bathroom locations for development and testing.
  const sampleBathrooms = [
    { building: 'Hamilton Library', floor: '3', roomNumber: '303A' },
    { building: 'Hamilton Library', floor: '3', roomNumber: '303B' },
    { building: 'Miller Hall', floor: '1', roomNumber: '104C' },
    { building: 'Architecture', floor: '3', roomNumber: '315' },
  ];

  for (const bathroom of sampleBathrooms) {
    // Added a lookup to avoid duplicates on sequential seed runs.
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

    // Added sample records with unknown hours and clearly noted placeholder values.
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

  await seedCampusRestrooms();
}

type CampusRestroom = Pick<
  Prisma.BathroomUncheckedCreateInput,
  'floor' | 'roomNumber' | 'type' | 'stallCount' | 'isAccessible' | 'amenities' | 'notes'
>;

const fourFloors = ['1', '2', '3', '4'];
const allGender = 'All-Gender / Single-Stall';
const combined = 'Multi-Stall (Men & Women)';
const periodProducts = 'Menstrual Product Dispenser';
const directoryNote = 'Listed by the UH Mānoa Office of Title IX as an accessible single-stall restroom.';
const wrcAccess = 'Warrior Recreation Center entry rules apply. Check facility hours before visiting.';

function allGenderRestroom(floor: string, roomNumber: string): CampusRestroom {
  return {
    floor,
    roomNumber,
    type: allGender,
    stallCount: 1,
    isAccessible: true,
    notes: directoryNote,
  };
}

function separateRestrooms(
  floors: string[],
  details: Omit<CampusRestroom, 'floor' | 'type'>,
): CampusRestroom[] {
  return floors.flatMap((floor) => ['Men', 'Women'].map((type) => ({ floor, type, ...details })));
}

const buildings: {
  name: string;
  aliases?: string[];
  position: [number, number];
  restrooms: CampusRestroom[];
}[] = [
  // Building-level pin positions derived from OpenStreetMap building locations.
  {
    name: 'Holmes Hall',
    position: [21.296940, -157.816075],
    restrooms: ['221', '271'].map((room) => allGenderRestroom('2', room)),
  },
  {
    name: 'POST Building',
    aliases: ['POST', 'Pacific Ocean Science and Technology', 'Pacific Ocean Sciences and Technology'],
    position: [21.297472, -157.816316],
    restrooms: [
      ...fourFloors.map((floor) => ({
        floor,
        type: combined,
        amenities: ['Manual Faucets', 'Paper Towels', 'Urinals'],
        notes: 'Separate men’s and women’s restrooms on this floor. Urinals are in the men’s room. Room numbers and hallway directions are unconfirmed.',
      })),
      ...['539', '625', '730', '828'].map((room, index) =>
        allGenderRestroom(String(index + 5), room)),
    ],
  },
  {
    name: 'Hawaiʻi Institute of Geophysics',
    aliases: ['Hawaii Institute of Geophysics', 'HIG'],
    position: [21.298184, -157.816495],
    restrooms: separateRestrooms(fourFloors, {
      isAccessible: false,
      amenities: ['Paper Towels'],
      notes: 'Multi-stall restroom. The layout was reported to be tight. No menstrual product dispenser reported.',
    }),
  },
  {
    name: 'Gartley Hall',
    position: [21.299531, -157.820221],
    restrooms: [
      allGenderRestroom('Basement', '011'),
      ...separateRestrooms(['1'], { isAccessible: true }),
    ],
  },
  {
    name: 'Kuykendall Hall',
    position: [21.298282, -157.817535],
    restrooms: ['1', '2', '3'].map((floor) => ({
      floor,
      type: 'Unknown',
      amenities: ['Touchless Faucets', 'Paper Towels'],
      notes: 'Restrooms are reported on this floor. Room numbers, door signage, and accessibility are unconfirmed.',
    })),
  },
  {
    name: 'Campus Center',
    position: [21.298397, -157.818899],
    restrooms: separateRestrooms(['2'], {
      isAccessible: true,
      amenities: [periodProducts],
      notes: 'The Campus Center floor plan shows the restrooms near the Subway location marked on the plan.',
    }),
  },
  {
    name: 'Warrior Recreation Center',
    aliases: ['WRC'],
    position: [21.298936, -157.818718],
    restrooms: [
      ...separateRestrooms(['1'], {
        amenities: [periodProducts],
        notes: `Toilets inside the locker room. ${wrcAccess}`,
      }),
      ...separateRestrooms(['2'], { amenities: [periodProducts], notes: wrcAccess }),
    ],
  },
  {
    name: 'Sakamaki Hall',
    position: [21.297500, -157.817056],
    restrooms: separateRestrooms(fourFloors, { amenities: ['Paper Towels'] }).map((restroom) => ({
      ...restroom,
      amenities: restroom.type === 'Men' ? ['Paper Towels', 'Urinals'] : ['Paper Towels'],
    })),
  },
];

async function seedCampusRestrooms() {
  await prisma.$transaction(async (transaction) => {
    // Serialize seed runs so roomless records can be matched without duplicates.
    await transaction.$executeRaw`LOCK TABLE "Bathroom" IN SHARE ROW EXCLUSIVE MODE`;

    for (const { name, aliases = [], position: [latitude, longitude], restrooms } of buildings) {
      for (const restroom of restrooms) {
        const existing = await transaction.bathroom.findFirst({
          where: {
            building: { in: [name, ...aliases], mode: 'insensitive' },
            floor: restroom.floor,
            ...(restroom.roomNumber
              ? { roomNumber: restroom.roomNumber }
              : { OR: [{ roomNumber: null }, { roomNumber: '' }], type: restroom.type }),
          },
          orderBy: { id: 'asc' },
        });

        const data = {
          ...restroom,
          building: name,
          roomNumber: restroom.roomNumber ?? null,
          stallCount: restroom.stallCount ?? null,
          isAccessible: restroom.isAccessible ?? null,
          amenities: restroom.amenities ?? [],
          latitude,
          longitude,
        };

        if (existing) {
          await transaction.bathroom.update({ where: { id: existing.id }, data });
        } else {
          await transaction.bathroom.create({ data });
        }
      }
    }
  });

}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
