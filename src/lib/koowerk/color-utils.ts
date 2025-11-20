import type React from "react";

/**
 * Generates a consistent color for a POD or session based on its ID
 * Uses a hash function to ensure the same ID always gets the same color
 */
export function getColorForId(id: string): string {
  // Simple hash function
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    // biome-ignore lint/suspicious/noBitwiseOperators: Required for hash function
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
    // biome-ignore lint/suspicious/noBitwiseOperators: Required for 32-bit conversion
    hash &= hash; // Convert to 32-bit integer
  }

  // Generate hue (0-360) from hash
  const hue = Math.abs(hash) % 360;

  // Use a vibrant saturation and lightness for colorful borders
  // Saturation: 60-80% for vibrant but not overwhelming colors
  // Lightness: 45-55% for good contrast
  // biome-ignore lint/suspicious/noBitwiseOperators: Required for hash extraction
  const saturation = 60 + (Math.abs(hash >> 8) % 20);
  // biome-ignore lint/suspicious/noBitwiseOperators: Required for hash extraction
  const lightness = 45 + (Math.abs(hash >> 16) % 10);

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/**
 * Gets a border color class for a POD or session card
 * Returns a style object with the border color
 */
export function getBorderColorStyle(id: string): React.CSSProperties {
  return {
    borderTopColor: getColorForId(id),
    borderTopWidth: "4px",
    borderTopStyle: "solid",
  };
}
