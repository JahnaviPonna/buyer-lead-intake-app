import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./auth";
import { insertBuyerSchema, updateBuyerSchema, type CSVBuyerRow, type CSVImportResult } from "@shared/schema";
import { z } from "zod";

// Rate limiting
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

function rateLimit(maxRequests: number = 10, windowMs: number = 60000) {
  return (req: any, res: any, next: any) => {
    const key = req.user?.id || req.ip;
    const now = Date.now();
    const windowStart = now - windowMs;

    if (!rateLimitStore.has(key)) {
      rateLimitStore.set(key, { count: 1, resetTime: now + windowMs });
      return next();
    }

    const limitData = rateLimitStore.get(key)!;
    
    if (now > limitData.resetTime) {
      limitData.count = 1;
      limitData.resetTime = now + windowMs;
      return next();
    }

    if (limitData.count >= maxRequests) {
      return res.status(429).json({ message: "Too many requests. Please try again later." });
    }

    limitData.count++;
    next();
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication
  await setupAuth(app);

  // Buyers API routes
  app.get("/api/buyers", isAuthenticated, async (req: any, res) => {
    try {
      const params = {
        page: req.query.page ? parseInt(req.query.page) : 1,
        search: req.query.search as string,
        city: req.query.city as string,
        propertyType: req.query.propertyType as string,
        status: req.query.status as string,
        timeline: req.query.timeline as string,
        sortBy: req.query.sortBy as string,
        sortOrder: req.query.sortOrder as "asc" | "desc",
      };

      const result = await storage.getBuyers(params, req.user.id);
      res.json(result);
    } catch (error) {
      console.error("Error fetching buyers:", error);
      res.status(500).json({ message: "Failed to fetch buyers" });
    }
  });

  app.get("/api/buyers/:id", isAuthenticated, async (req: any, res) => {
    try {
      const buyer = await storage.getBuyer(req.params.id);
      if (!buyer) {
        return res.status(404).json({ message: "Buyer not found" });
      }

      // Check if user can view this buyer (for now, all authenticated users can view)
      res.json(buyer);
    } catch (error) {
      console.error("Error fetching buyer:", error);
      res.status(500).json({ message: "Failed to fetch buyer" });
    }
  });

  app.post("/api/buyers", isAuthenticated, rateLimit(5, 60000), async (req: any, res) => {
    try {
      const validatedData = insertBuyerSchema.parse({
        ...req.body,
        ownerId: req.user.id,
      });

      const buyer = await storage.createBuyer(validatedData);

      // Create history entry
      await storage.createHistoryEntry({
        buyerId: buyer.id,
        changedBy: req.user.id,
        diff: { action: "created", ...validatedData },
      });

      res.status(201).json(buyer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error creating buyer:", error);
      res.status(500).json({ message: "Failed to create buyer" });
    }
  });

  app.put("/api/buyers/:id", isAuthenticated, rateLimit(10, 60000), async (req: any, res) => {
    try {
      const oldBuyer = await storage.getBuyer(req.params.id);
      if (!oldBuyer) {
        return res.status(404).json({ message: "Buyer not found" });
      }

      if (oldBuyer.ownerId !== req.user.id) {
        return res.status(403).json({ message: "Not authorized to edit this buyer" });
      }

      const validatedData = updateBuyerSchema.parse(req.body);
      const updatedBuyer = await storage.updateBuyer(req.params.id, validatedData, req.user.id);

      if (!updatedBuyer) {
        return res.status(409).json({ message: "Record has been modified. Please refresh and try again." });
      }

      // Create history entry with diff
      const diff = Object.keys(validatedData).reduce((acc, key) => {
        if (key !== 'updatedAt' && validatedData[key] !== oldBuyer[key]) {
          acc[key] = { old: oldBuyer[key], new: validatedData[key] };
        }
        return acc;
      }, {} as any);

      if (Object.keys(diff).length > 0) {
        await storage.createHistoryEntry({
          buyerId: updatedBuyer.id,
          changedBy: req.user.id,
          diff,
        });
      }

      res.json(updatedBuyer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      if (error.message.includes("modified by another user")) {
        return res.status(409).json({ message: error.message });
      }
      console.error("Error updating buyer:", error);
      res.status(500).json({ message: "Failed to update buyer" });
    }
  });

  app.delete("/api/buyers/:id", isAuthenticated, async (req: any, res) => {
    try {
      const deleted = await storage.deleteBuyer(req.params.id, req.user.id);
      if (!deleted) {
        return res.status(404).json({ message: "Buyer not found or not authorized" });
      }

      res.json({ message: "Buyer deleted successfully" });
    } catch (error) {
      console.error("Error deleting buyer:", error);
      res.status(500).json({ message: "Failed to delete buyer" });
    }
  });

  // Buyer history
  app.get("/api/buyers/:id/history", isAuthenticated, async (req: any, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit) : 5;
      const history = await storage.getBuyerHistory(req.params.id, limit);
      res.json(history);
    } catch (error) {
      console.error("Error fetching buyer history:", error);
      res.status(500).json({ message: "Failed to fetch buyer history" });
    }
  });

  // CSV Import
  app.post("/api/buyers/import", isAuthenticated, rateLimit(1, 60000), async (req: any, res) => {
    try {
      const { csvData }: { csvData: CSVBuyerRow[] } = req.body;

      if (!csvData || !Array.isArray(csvData)) {
        return res.status(400).json({ message: "Invalid CSV data" });
      }

      if (csvData.length > 200) {
        return res.status(400).json({ message: "Maximum 200 rows allowed" });
      }

      const results: CSVImportResult[] = [];
      const validBuyers: any[] = [];

      // Validate each row
      csvData.forEach((row, index) => {
        const errors: string[] = [];
        
        try {
          // Convert string values to appropriate types
          const processedRow = {
            fullName: row.fullName?.trim(),
            email: row.email?.trim() || undefined,
            phone: row.phone?.trim(),
            city: row.city?.trim(),
            propertyType: row.propertyType?.trim(),
            bhk: row.bhk?.trim() || undefined,
            purpose: row.purpose?.trim(),
            budgetMin: row.budgetMin ? parseInt(row.budgetMin) : undefined,
            budgetMax: row.budgetMax ? parseInt(row.budgetMax) : undefined,
            timeline: row.timeline?.trim(),
            source: row.source?.trim(),
            notes: row.notes?.trim() || undefined,
            tags: row.tags ? row.tags.split('|').map(t => t.trim()).filter(Boolean) : undefined,
            status: (row.status?.trim() || "New") as any,
            ownerId: req.user.id,
          };

          const validatedData = insertBuyerSchema.parse(processedRow);
          
          results.push({
            rowIndex: index + 1,
            isValid: true,
            errors: [],
            data: validatedData,
          });
          
          validBuyers.push(validatedData);
        } catch (error) {
          if (error instanceof z.ZodError) {
            errors.push(...error.errors.map(e => `${e.path.join('.')}: ${e.message}`));
          } else {
            errors.push(error.message || "Unknown validation error");
          }
          
          results.push({
            rowIndex: index + 1,
            isValid: false,
            errors,
          });
        }
      });

      res.json({
        results,
        validCount: validBuyers.length,
        errorCount: results.filter(r => !r.isValid).length,
        totalCount: csvData.length,
      });
    } catch (error) {
      console.error("Error processing CSV import:", error);
      res.status(500).json({ message: "Failed to process CSV import" });
    }
  });

  app.post("/api/buyers/import/confirm", isAuthenticated, rateLimit(1, 60000), async (req: any, res) => {
    try {
      const { buyers }: { buyers: any[] } = req.body;

      if (!buyers || !Array.isArray(buyers)) {
        return res.status(400).json({ message: "Invalid buyers data" });
      }

      const createdBuyers = [];
      
      // Import in batches for better performance
      for (const buyerData of buyers) {
        try {
          const buyer = await storage.createBuyer(buyerData);
          
          // Create history entry
          await storage.createHistoryEntry({
            buyerId: buyer.id,
            changedBy: req.user.id,
            diff: { action: "imported", ...buyerData },
          });
          
          createdBuyers.push(buyer);
        } catch (error) {
          console.error("Error creating buyer during import:", error);
          // Continue with next buyer
        }
      }

      res.json({
        message: `Successfully imported ${createdBuyers.length} buyers`,
        importedCount: createdBuyers.length,
        buyers: createdBuyers,
      });
    } catch (error) {
      console.error("Error confirming CSV import:", error);
      res.status(500).json({ message: "Failed to import buyers" });
    }
  });

  // CSV Export
  app.get("/api/buyers/export", isAuthenticated, async (req: any, res) => {
    try {
      const params = {
        search: req.query.search as string,
        city: req.query.city as string,
        propertyType: req.query.propertyType as string,
        status: req.query.status as string,
        timeline: req.query.timeline as string,
        scope: req.query.scope as string, // 'all', 'filtered', 'owned'
      };

      const userId = params.scope === 'owned' ? req.user.id : undefined;
      const result = await storage.getBuyers({ ...params, page: 1 }, userId);

      // Get all results (not paginated)
      const allResults = await storage.getBuyers(
        { ...params, page: 1 }, 
        userId
      );

      const csvHeaders = [
        'fullName', 'email', 'phone', 'city', 'propertyType', 'bhk', 
        'purpose', 'budgetMin', 'budgetMax', 'timeline', 'source', 
        'notes', 'tags', 'status'
      ];

      const csvRows = allResults.buyers.map(buyer => ({
        fullName: buyer.fullName,
        email: buyer.email || '',
        phone: buyer.phone,
        city: buyer.city,
        propertyType: buyer.propertyType,
        bhk: buyer.bhk || '',
        purpose: buyer.purpose,
        budgetMin: buyer.budgetMin || '',
        budgetMax: buyer.budgetMax || '',
        timeline: buyer.timeline,
        source: buyer.source,
        notes: buyer.notes || '',
        tags: buyer.tags ? buyer.tags.join('|') : '',
        status: buyer.status,
      }));

      res.json({
        headers: csvHeaders,
        data: csvRows,
        count: csvRows.length,
      });
    } catch (error) {
      console.error("Error exporting buyers:", error);
      res.status(500).json({ message: "Failed to export buyers" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
