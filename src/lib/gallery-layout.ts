interface ImageSize {
  width: number;
  height: number;
}

interface GalleryPlacement {
  row: number;
  column: number;
  span: number;
}

/**
 * Three-column positions for images in display order (newest to oldest).
 *
 * 规则：
 * - 横版（width >= height）占 2 格，竖版占 1 格。
 * - 每行最多 3 格，且最多一个横版。
 * - 除最后一行外，每行尽量占满 3 格。
 * - 当当前行已占 2 格且下一张是横版时，从后面提前最近的一个竖版补满当前行。
 * - 如果后面没有竖版可补，则当前行留空 1 格，横版单独占下一行 2 格。
 * - 最后一行允许不满。
 */
export function getGalleryLayout(images: readonly ImageSize[]): GalleryPlacement[] {
  const n = images.length;
  if (n === 0) return [];

  const wide = images.map((image) => image.width >= image.height);
  const placements: (GalleryPlacement | null)[] = new Array(n).fill(null);

  let row = 1;
  let used = 0; // 当前行已用格数，0/1/2
  let hasWide = false; // 当前行是否已有横版

  const finishRow = () => {
    row++;
    used = 0;
    hasWide = false;
  };

  const place = (index: number, span: number) => {
    const column = used + 1;
    placements[index] = { row, column, span };
    used += span;
    if (span === 2) hasWide = true;
    if (used >= 3) finishRow();
  };

  for (let index = 0; index < n; index++) {
    // 已被提前作为补位竖版放置过
    if (placements[index] !== null) continue;

    // 竖版：占 1 格，直接放入当前行
    if (!wide[index]) {
      place(index, 1);
      continue;
    }

    // 横版：当前行还有至少 2 格空位，直接放
    if (used <= 1) {
      place(index, 2);
      continue;
    }

    // used === 2，横版放不下，尝试从后面借一个最近的竖版补满当前行
    let borrowIndex = -1;
    for (let j = index + 1; j < n; j++) {
      if (!wide[j] && placements[j] === null) {
        borrowIndex = j;
        break;
      }
    }

    if (borrowIndex !== -1) {
      // 借位竖版补满当前行，触发自动换行；当前横版顺延到下一行
      place(borrowIndex, 1);
      index--;
    } else {
      // 无解：当前行留空 1 格，横版单独占下一行 2 格
      finishRow();
      place(index, 2);
    }
  }

  return placements as GalleryPlacement[];
}