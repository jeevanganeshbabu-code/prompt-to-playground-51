import { z } from "zod";
import { SOLUTION_CATEGORIES } from "./analysis-core";

export const COUNTRIES = [
  "European Union",
  "United States",
  "United Kingdom",
  "China",
  "India",
  "Russia",
  "Brazil",
  "Singapore",
  "Australia",
  "Japan",
  "Canada",
  "South Korea",
  "Switzerland",
  "United Arab Emirates",
] as const;

export const SECTORS = [
  "Cloud & SaaS",
  "Financial services",
  "Healthcare",
  "E-commerce",
  "AI & machine learning",
  "Telecommunications",
  "Other",
] as const;

export const analysisInputSchema = z.object({
  productName: z.string().trim().min(2, "Enter a product name").max(120),
  productDescription: z.string().trim().min(10, "Describe the product in a sentence or two").max(2000),
  proposedFeature: z.string().trim().min(10, "Describe the feature you want to launch").max(2000),
  sector: z.string().trim().min(1, "Pick a sector").max(80),
  countries: z.array(z.string().min(1).max(60)).min(2, "Pick at least two countries").max(10),
  jurisdictions: z.string().trim().max(500),
  dataProcessing: z.string().trim().min(10, "Describe what data is processed and where").max(3000),
});
export type AnalysisInput = z.infer<typeof analysisInputSchema>;

export const solutionsInputSchema = z.object({
  analysisId: z.string().uuid(),
  categories: z.array(z.enum(SOLUTION_CATEGORIES)).min(1).max(SOLUTION_CATEGORIES.length),
});
