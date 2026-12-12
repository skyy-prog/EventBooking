import type { SeatSection } from '../models/Seat';

export interface SectionLayoutConfig {
  name: SeatSection;
  tier: string;
  price: number;
  rows: number;
  baseRadius: number;
  rowSpacing: number;
  baseElevation: number;
  elevationStep: number;
  arcAngle: number;
}

export interface VenueLayoutConfig {
  stage: {
    width: number;
    depth: number;
    elevation: number;
    z: number;
  };
  sections: SectionLayoutConfig[];
  totalGeneratedSeats: number;
}

export interface GeneratedSeatBlueprint {
  section: SeatSection;
  row: string;
  number: number;
  price: number;
  rowIndex: number;
  colIndex: number;
  x: number;
  y: number;
  z: number;
  rotationY: number;
}

function rowLabel(index: number): string {
  // A..Z, then AA..AZ, BA..BZ, etc.
  if (index < 26) return String.fromCharCode(65 + index);
  const first = Math.floor(index / 26) - 1;
  const second = index % 26;
  return String.fromCharCode(65 + first) + String.fromCharCode(65 + second);
}

/**
 * Generates a data-driven curved stadium/theatre seat layout from event totalSeats & basePrice.
 * Supports small venues (90 seats) up to large arenas (5,000 seats) cleanly.
 */
export function buildVenueLayout(
  totalSeatsInput: number,
  basePricePaise: number,
): { layout: VenueLayoutConfig; seats: GeneratedSeatBlueprint[] } {
  const targetSeats = Math.max(1, Math.min(totalSeatsInput, 5000));

  const tierPrice = (mult: number) =>
    basePricePaise === 0 ? 0 : Math.round((basePricePaise * mult) / 100) * 100;

  // Allocate seats across the 4 sections proportionally, ensuring small events still have variety.
  const sectionSpecs: Array<{
    name: SeatSection;
    tier: string;
    share: number;
    price: number;
    minCols: number;
    maxCols: number;
    rowSpacing: number;
    elevationStep: number;
    arcAngle: number;
  }> = [
    {
      name: 'Front Row',
      tier: 'Front Row VIP',
      share: 0.09,
      price: tierPrice(1.6),
      minCols: 8,
      maxCols: 36,
      rowSpacing: 1.55,
      elevationStep: 0.25,
      arcAngle: Math.PI * 0.48,
    },
    {
      name: 'Premium',
      tier: 'Premium Lower',
      share: 0.28,
      price: tierPrice(1.25),
      minCols: 10,
      maxCols: 64,
      rowSpacing: 1.55,
      elevationStep: 0.36,
      arcAngle: Math.PI * 0.6,
    },
    {
      name: 'Standard',
      tier: 'Standard Bowl',
      share: 0.4,
      price: basePricePaise,
      minCols: 12,
      maxCols: 88,
      rowSpacing: 1.6,
      elevationStep: 0.46,
      arcAngle: Math.PI * 0.68,
    },
    {
      name: 'Balcony',
      tier: 'Upper Balcony',
      share: 0.23,
      price: tierPrice(0.75),
      minCols: 12,
      maxCols: 96,
      rowSpacing: 1.65,
      elevationStep: 0.56,
      arcAngle: Math.PI * 0.72,
    },
  ];

  // Calculate exact per-section seat budgets summing to targetSeats
  const budgets = sectionSpecs.map((spec) => Math.floor(targetSeats * spec.share));
  let remainder = targetSeats - budgets.reduce((a, b) => a + b, 0);
  // Distribute remaining seats starting from Standard/Premium/Front Row
  const order = [2, 1, 0, 3];
  let oi = 0;
  while (remainder > 0) {
    budgets[order[oi % order.length]] += 1;
    remainder -= 1;
    oi += 1;
  }

  // Ensure Front Row has at least 1 seat when targetSeats >= 4
  if (targetSeats >= 4 && budgets[0] === 0) {
    const donor = budgets.findIndex((b) => b > 1);
    if (donor !== -1) {
      budgets[donor] -= 1;
      budgets[0] += 1;
    }
  }

  const stageZ = -18;
  let currentRadius = 9.5;
  let currentElevation = 0.4;
  let globalRowIndex = 0;

  const sections: SectionLayoutConfig[] = [];
  const seats: GeneratedSeatBlueprint[] = [];

  sectionSpecs.forEach((spec, sIdx) => {
    const budget = budgets[sIdx];
    if (budget <= 0) return;

    // Choose comfortable column count for this section's budget
    const idealCols = Math.max(
      spec.minCols,
      Math.min(spec.maxCols, Math.ceil(Math.sqrt(budget * 3.4))),
    );
    const numRows = Math.max(1, Math.ceil(budget / idealCols));
    const sectionStartRadius = currentRadius;
    const sectionStartElevation = currentElevation;

    sections.push({
      name: spec.name,
      tier: spec.tier,
      price: spec.price,
      rows: numRows,
      baseRadius: sectionStartRadius,
      rowSpacing: spec.rowSpacing,
      baseElevation: sectionStartElevation,
      elevationStep: spec.elevationStep,
      arcAngle: spec.arcAngle,
    });

    let remainingInSection = budget;
    for (let r = 0; r < numRows && remainingInSection > 0; r++) {
      const rowsLeft = numRows - r;
      const colsThisRow = Math.ceil(remainingInSection / rowsLeft);
      const radius = sectionStartRadius + r * spec.rowSpacing;
      const y = sectionStartElevation + r * spec.elevationStep;

      // Add a slight centre aisle + side aisle angle gaps for realism when row is wide
      const effectiveCols = colsThisRow;
      const aisleGap = effectiveCols >= 14 ? 0.045 : 0;

      for (let c = 0; c < effectiveCols; c++) {
        const t = effectiveCols === 1 ? 0.5 : c / (effectiveCols - 1);
        let angle = (t - 0.5) * spec.arcAngle;
        if (aisleGap > 0) {
          angle += t < 0.5 ? -aisleGap * 0.5 : aisleGap * 0.5;
        }

        const x = Math.sin(angle) * radius;
        const z = stageZ + Math.cos(angle) * radius;
        // Face directly toward the stage at (0, stageElevation, stageZ)
        const rotationY = Math.atan2(-x, stageZ - z);

        seats.push({
          section: spec.name,
          row: rowLabel(globalRowIndex),
          number: c + 1,
          price: spec.price,
          rowIndex: globalRowIndex,
          colIndex: c,
          x: Number(x.toFixed(3)),
          y: Number(y.toFixed(3)),
          z: Number(z.toFixed(3)),
          rotationY: Number(rotationY.toFixed(4)),
        });
      }

      remainingInSection -= colsThisRow;
      globalRowIndex += 1;
    }

    // Add aisle/tier gap before next section (bigger drop/rise before Balcony)
    const sectionGap = spec.name === 'Standard' ? 3.2 : 2.1;
    const elevationGap = spec.name === 'Standard' ? 2.4 : 0.7;
    currentRadius = sectionStartRadius + numRows * spec.rowSpacing + sectionGap;
    currentElevation =
      sectionStartElevation + numRows * spec.elevationStep + elevationGap;
  });

  const layout: VenueLayoutConfig = {
    stage: {
      width: 15,
      depth: 6.5,
      elevation: 1.4,
      z: stageZ,
    },
    sections,
    totalGeneratedSeats: seats.length,
  };

  return { layout, seats };
}
