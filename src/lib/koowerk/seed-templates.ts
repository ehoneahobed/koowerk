/**
 * Seed script to populate default flow templates
 * Run this after migrations to populate the database with default templates
 */

import { prisma } from "@/lib/prisma";
import { defaultTemplates } from "./flow-templates";

export async function seedFlowTemplates() {
  console.log("Seeding flow templates...");

  for (const template of defaultTemplates) {
    try {
      // Check if template already exists
      const existing = await prisma.focusFlowTemplate.findUnique({
        where: { name: template.name },
      });

      if (existing) {
        console.log(`Template "${template.name}" already exists, skipping...`);
        continue;
      }

      // Create template with phases
      await prisma.focusFlowTemplate.create({
        data: {
          name: template.name,
          description: template.description,
          icon: template.icon || null,
          isSystem: true,
          phases: {
            create: template.phases.map((phase) => ({
              type: phase.type,
              name: phase.name,
              description: phase.description || null,
              prompt: phase.prompt || null,
              duration: phase.duration,
              order: phase.order,
              musicUrl: phase.musicUrl || null,
            })),
          },
        },
      });

      console.log(`Created template: "${template.name}"`);
    } catch (error) {
      console.error(`Error creating template "${template.name}":`, error);
    }
  }

  console.log("Finished seeding flow templates!");
}

// Run if called directly
if (require.main === module) {
  seedFlowTemplates()
    .then(() => {
      console.log("Seeding complete!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Seeding failed:", error);
      process.exit(1);
    });
}
