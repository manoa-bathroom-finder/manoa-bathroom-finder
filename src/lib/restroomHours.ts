type FacilityHours = {
  label: string;
  source?: string;
  note?: string;
  schedule: [days: string, opens: string, closes: string][];
};

const hamilton: FacilityHours = {
  label: 'Library building hours for regular Fall 2026 weeks',
  source: 'https://manoa.hawaii.edu/library/about/visiting-the-library/hours',
  note: 'Exam weeks, breaks, and holidays have different hours.',
  schedule: [
    ['Mon–Thu', '8:00 AM', '10:00 PM'],
    ['Fri', '8:00 AM', '6:00 PM'],
    ['Sat', '9:00 AM', '5:00 PM'],
    ['Sun', 'Noon', '10:00 PM'],
  ],
};

const campusCenter: FacilityHours = {
  label: 'Campus Center building hours for Fall 2026',
  source: 'https://manoa.hawaii.edu/studentlife/campus-center-complex/',
  note: 'Closed on holidays listed by UH.',
  schedule: [
    ['Mon–Fri', '6:00 AM', '10:00 PM'],
    ['Sat', '8:00 AM', '6:00 PM'],
    ['Sun', 'Closed', 'Closed'],
  ],
};

const wrc: FacilityHours = {
  label: 'Warrior Recreation Center facility hours for Fall 2026',
  source: 'https://manoa.hawaii.edu/studentlife/recreation/facilities-hours/',
  note: 'Facility entry rules apply. Closes at 1:00 PM on home football Saturdays. Holiday and break hours may vary.',
  schedule: [
    ['Mon–Thu', '6:00 AM', '10:00 PM'],
    ['Fri', '6:00 AM', '9:00 PM'],
    ['Sat–Sun', '10:00 AM', '6:00 PM'],
  ],
};

const weekdayHours: FacilityHours = {
  label: 'Reported building hours',
  schedule: [
    ['Mon–Fri', '8:00 AM', '5:00 PM'],
    ['Sat–Sun', 'Closed', 'Closed'],
  ],
};

const weekdayBuildings = new Set([
  'architecture',
  'architecture school',
  'gartley hall',
  'hawaiʻi institute of geophysics',
  'hawaii institute of geophysics',
  'hig',
  'holmes hall',
  'kuykendall hall',
  'miller hall',
  'pacific ocean science and technology',
  'pacific ocean sciences and technology',
  'post',
  'post building',
  'sakamaki hall',
]);

export function getFacilityHours({ building, floor, roomNumber }: {
  building: string;
  floor: string;
  roomNumber: string | null;
}): FacilityHours | undefined {
  const name = building.trim().toLowerCase();
  if (name === 'hamilton library' && floor === '3' && ['303A', '303B'].includes(roomNumber ?? '')) {
    return hamilton;
  }
  if (name === 'campus center' && floor === '2') {
    return campusCenter;
  }
  if (['warrior recreation center', 'wrc'].includes(name) && ['1', '2'].includes(floor)) {
    return wrc;
  }
  if (weekdayBuildings.has(name)) {
    return weekdayHours;
  }
}
