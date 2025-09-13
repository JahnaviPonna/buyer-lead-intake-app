import { z } from 'zod';

// Phone validation
export const phoneValidation = z.string()
  .min(10, "Phone number must be at least 10 digits")
  .max(15, "Phone number must be at most 15 digits")
  .regex(/^\+?[\d\s\-\(\)]+$/, "Invalid phone number format");

// Email validation (optional)
export const optionalEmailValidation = z.string()
  .email("Invalid email format")
  .optional()
  .or(z.literal(""));

// Budget validation
export const budgetValidation = z.object({
  budgetMin: z.number().int().positive().optional(),
  budgetMax: z.number().int().positive().optional(),
}).refine((data) => {
  if (data.budgetMin && data.budgetMax && data.budgetMax < data.budgetMin) {
    return false;
  }
  return true;
}, {
  message: "Maximum budget must be greater than or equal to minimum budget",
  path: ["budgetMax"],
});

// Property type and BHK validation
export const propertyBhkValidation = z.object({
  propertyType: z.enum(["Apartment", "Villa", "Plot", "Office", "Retail"]),
  bhk: z.enum(["1", "2", "3", "4", "Studio"]).optional(),
}).refine((data) => {
  // BHK required for Apartment/Villa
  if ((data.propertyType === "Apartment" || data.propertyType === "Villa") && !data.bhk) {
    return false;
  }
  // BHK not allowed for other property types
  if (data.propertyType !== "Apartment" && data.propertyType !== "Villa" && data.bhk) {
    return false;
  }
  return true;
}, {
  message: "BHK is required for Apartments and Villas only",
  path: ["bhk"],
});

// CSV row validation
export const csvRowValidation = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters").max(80, "Name too long"),
  email: optionalEmailValidation,
  phone: phoneValidation,
  city: z.enum(["Chandigarh", "Mohali", "Zirakpur", "Panchkula", "Other"]),
  propertyType: z.enum(["Apartment", "Villa", "Plot", "Office", "Retail"]),
  bhk: z.enum(["1", "2", "3", "4", "Studio"]).optional(),
  purpose: z.enum(["Buy", "Rent"]),
  budgetMin: z.number().int().positive().optional(),
  budgetMax: z.number().int().positive().optional(),
  timeline: z.enum(["0-3m", "3-6m", ">6m", "Exploring"]),
  source: z.enum(["Website", "Referral", "Walk-in", "Call", "Other"]),
  notes: z.string().max(1000, "Notes too long").optional(),
  tags: z.array(z.string()).optional(),
  status: z.enum(["New", "Qualified", "Contacted", "Visited", "Negotiation", "Converted", "Dropped"]).default("New"),
});

// Validation helper functions
export function validateCsvRow(row: any): { isValid: boolean; errors: string[]; data?: any } {
  const errors: string[] = [];
  
  try {
    // Basic validation
    const validatedRow = csvRowValidation.parse(row);
    
    // Additional business logic validation
    const propertyBhkResult = propertyBhkValidation.safeParse({
      propertyType: validatedRow.propertyType,
      bhk: validatedRow.bhk,
    });
    
    if (!propertyBhkResult.success) {
      errors.push(...propertyBhkResult.error.errors.map(e => e.message));
    }
    
    const budgetResult = budgetValidation.safeParse({
      budgetMin: validatedRow.budgetMin,
      budgetMax: validatedRow.budgetMax,
    });
    
    if (!budgetResult.success) {
      errors.push(...budgetResult.error.errors.map(e => e.message));
    }
    
    if (errors.length > 0) {
      return { isValid: false, errors };
    }
    
    return { isValid: true, errors: [], data: validatedRow };
  } catch (error) {
    if (error instanceof z.ZodError) {
      errors.push(...error.errors.map(e => `${e.path.join('.')}: ${e.message}`));
    } else {
      errors.push("Unknown validation error");
    }
    
    return { isValid: false, errors };
  }
}

// Rate limiting validation
export function validateRateLimit(userRequests: Map<string, number>, userId: string, maxRequests: number = 10): boolean {
  const currentRequests = userRequests.get(userId) || 0;
  return currentRequests < maxRequests;
}
