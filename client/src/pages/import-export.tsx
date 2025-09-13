import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Upload, Download, FileDown, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { CSVImportResult, CSVBuyerRow } from "@shared/schema";

interface ImportResults {
  results: CSVImportResult[];
  validCount: number;
  errorCount: number;
  totalCount: number;
}

export default function ImportExportPage() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importResults, setImportResults] = useState<ImportResults | null>(null);
  const [exportScope, setExportScope] = useState<"all" | "filtered" | "owned">("filtered");

  const processCsvMutation = useMutation({
    mutationFn: async (csvData: CSVBuyerRow[]) => {
      const res = await apiRequest("POST", "/api/buyers/import", { csvData });
      return await res.json() as ImportResults;
    },
    onSuccess: (results) => {
      setImportResults(results);
      toast({
        title: "CSV Processed",
        description: `Found ${results.validCount} valid rows and ${results.errorCount} errors`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Import Error",
        description: error.message || "Failed to process CSV",
        variant: "destructive",
      });
    },
  });

  const confirmImportMutation = useMutation({
    mutationFn: async (validBuyers: any[]) => {
      const res = await apiRequest("POST", "/api/buyers/import/confirm", { buyers: validBuyers });
      return await res.json();
    },
    onSuccess: (result) => {
      toast({
        title: "Import Successful",
        description: `Successfully imported ${result.importedCount} leads`,
      });
      setImportResults(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Import Error", 
        description: error.message || "Failed to import leads",
        variant: "destructive",
      });
    },
  });

  const exportMutation = useMutation({
    mutationFn: async (scope: string) => {
      const res = await apiRequest("GET", `/api/buyers/export?scope=${scope}`, undefined);
      return await res.json();
    },
    onSuccess: (data) => {
      // Create and download CSV
      const headers = data.headers.join(',');
      const rows = data.data.map((row: any) => 
        data.headers.map((header: string) => `"${row[header] || ''}"`).join(',')
      );
      const csvContent = [headers, ...rows].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `buyer-leads-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Export Successful",
        description: `Exported ${data.count} leads`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Export Error",
        description: error.message || "Failed to export data",
        variant: "destructive",
      });
    },
  });

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      toast({
        title: "Invalid File",
        description: "Please select a CSV file",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      toast({
        title: "File Too Large",
        description: "File size must be less than 5MB",
        variant: "destructive",
      });
      return;
    }

    try {
      const text = await file.text();
      const lines = text.trim().split('\n');
      
      if (lines.length === 0) {
        toast({
          title: "Empty File",
          description: "CSV file appears to be empty",
          variant: "destructive",
        });
        return;
      }

      if (lines.length > 201) { // Header + 200 data rows
        toast({
          title: "Too Many Rows",
          description: "Maximum 200 data rows allowed",
          variant: "destructive",
        });
        return;
      }

      // Parse CSV
      const [headerLine, ...dataLines] = lines;
      const headers = headerLine.split(',').map(h => h.replace(/"/g, '').trim());
      
      const expectedHeaders = [
        'fullName', 'email', 'phone', 'city', 'propertyType', 'bhk', 
        'purpose', 'budgetMin', 'budgetMax', 'timeline', 'source', 
        'notes', 'tags', 'status'
      ];

      // Validate headers
      const missingHeaders = expectedHeaders.filter(h => !headers.includes(h));
      if (missingHeaders.length > 0) {
        toast({
          title: "Invalid Headers",
          description: `Missing required headers: ${missingHeaders.join(', ')}`,
          variant: "destructive",
        });
        return;
      }

      // Parse data rows
      const csvData: CSVBuyerRow[] = dataLines.map(line => {
        const values = line.split(',').map(v => v.replace(/"/g, '').trim());
        const row: any = {};
        headers.forEach((header, index) => {
          row[header] = values[index] || '';
        });
        return row as CSVBuyerRow;
      });

      processCsvMutation.mutate(csvData);
    } catch (error) {
      toast({
        title: "Parse Error",
        description: "Failed to parse CSV file",
        variant: "destructive",
      });
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = () => {
    if (!importResults) return;
    
    const validBuyers = importResults.results
      .filter(r => r.isValid && r.data)
      .map(r => r.data);
    
    confirmImportMutation.mutate(validBuyers);
  };

  const downloadTemplate = () => {
    const headers = [
      'fullName', 'email', 'phone', 'city', 'propertyType', 'bhk',
      'purpose', 'budgetMin', 'budgetMax', 'timeline', 'source',
      'notes', 'tags', 'status'
    ];
    
    const sampleData = [
      'John Doe', 'john@example.com', '+91 9876543210', 'Chandigarh', 'Apartment', '3',
      'Buy', '5000000', '7500000', '0-3m', 'Website', 'Interested in premium apartments', 'hot lead|referral', 'New'
    ];

    const csvContent = [
      headers.join(','),
      sampleData.map(value => `"${value}"`).join(',')
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'buyer-leads-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col" data-testid="import-export-page">
      <header className="bg-card border-b border-border p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" data-testid="button-back">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h2 className="text-2xl font-semibold text-foreground" data-testid="text-page-title">
                Import & Export
              </h2>
              <p className="text-muted-foreground">Bulk import leads from CSV or export current data</p>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* CSV Import Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center space-x-3">
                <Upload className="text-primary text-xl" />
                <CardTitle>CSV Import</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted p-4 rounded-lg">
                <h4 className="font-medium text-foreground mb-2">Required CSV Format</h4>
                <code className="text-sm text-muted-foreground block bg-background p-3 rounded border border-border overflow-x-auto">
                  fullName,email,phone,city,propertyType,bhk,purpose,budgetMin,budgetMax,timeline,source,notes,tags,status
                </code>
                <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                  <li>• Maximum 200 rows allowed</li>
                  <li>• Headers must match exactly</li>
                  <li>• Tags should be pipe-separated (tag1|tag2)</li>
                  <li>• BHK required only for Apartment/Villa properties</li>
                </ul>
              </div>

              <div 
                className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
                data-testid="div-file-dropzone"
              >
                <Upload className="w-12 h-12 text-muted-foreground mb-4 mx-auto" />
                <p className="text-lg font-medium text-foreground mb-2">Drop CSV file here or click to browse</p>
                <p className="text-sm text-muted-foreground mb-4">Supported: .csv files up to 5MB</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="hidden"
                  data-testid="input-csv-file"
                />
                <Button disabled={processCsvMutation.isPending} data-testid="button-choose-file">
                  {processCsvMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Choose File
                </Button>
              </div>

              {/* Import Results */}
              {importResults && (
                <div className="space-y-4" data-testid="div-import-results">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-foreground">Import Results</h4>
                    <div className="flex space-x-2">
                      <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded-full text-xs font-medium">
                        {importResults.validCount} Valid
                      </span>
                      <span className="px-2 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 rounded-full text-xs font-medium">
                        {importResults.errorCount} Errors
                      </span>
                    </div>
                  </div>
                  
                  <div className="overflow-x-auto scrollbar-custom max-h-96 overflow-y-auto">
                    <Table>
                      <TableHeader className="sticky top-0 bg-muted">
                        <TableRow>
                          <TableHead>Row</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Error Message</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {importResults.results.map((result) => (
                          <TableRow key={result.rowIndex} data-testid={`row-import-result-${result.rowIndex}`}>
                            <TableCell>{result.rowIndex}</TableCell>
                            <TableCell>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                result.isValid 
                                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                  : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              }`}>
                                {result.isValid ? 'Valid' : 'Error'}
                              </span>
                            </TableCell>
                            <TableCell>{result.data?.fullName || '-'}</TableCell>
                            <TableCell>
                              {result.errors.length > 0 ? (
                                <div className="text-destructive text-xs">
                                  {result.errors.map((error, idx) => (
                                    <div key={idx}>{error}</div>
                                  ))}
                                </div>
                              ) : (
                                '-'
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  
                  <div className="flex justify-end space-x-3">
                    <Button 
                      variant="outline" 
                      onClick={() => setImportResults(null)}
                      data-testid="button-cancel-import"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleConfirmImport}
                      disabled={importResults.validCount === 0 || confirmImportMutation.isPending}
                      data-testid="button-confirm-import"
                    >
                      {confirmImportMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Import Valid Rows ({importResults.validCount})
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* CSV Export Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center space-x-3">
                <FileDown className="text-primary text-xl" />
                <CardTitle>CSV Export</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">Export leads based on your current filters and search criteria.</p>
              
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <input 
                    type="radio" 
                    id="export-all" 
                    name="export-scope" 
                    value="all" 
                    checked={exportScope === "all"}
                    onChange={(e) => setExportScope("all")}
                    className="w-4 h-4 text-primary border-border focus:ring-ring" 
                    data-testid="radio-export-all"
                  />
                  <label htmlFor="export-all" className="text-sm font-medium text-foreground">
                    Export all accessible leads
                  </label>
                </div>
                <div className="flex items-center space-x-3">
                  <input 
                    type="radio" 
                    id="export-filtered" 
                    name="export-scope" 
                    value="filtered" 
                    checked={exportScope === "filtered"}
                    onChange={(e) => setExportScope("filtered")}
                    className="w-4 h-4 text-primary border-border focus:ring-ring" 
                    data-testid="radio-export-filtered"
                  />
                  <label htmlFor="export-filtered" className="text-sm font-medium text-foreground">
                    Export current filtered results
                  </label>
                </div>
                <div className="flex items-center space-x-3">
                  <input 
                    type="radio" 
                    id="export-owned" 
                    name="export-scope" 
                    value="owned" 
                    checked={exportScope === "owned"}
                    onChange={(e) => setExportScope("owned")}
                    className="w-4 h-4 text-primary border-border focus:ring-ring" 
                    data-testid="radio-export-owned"
                  />
                  <label htmlFor="export-owned" className="text-sm font-medium text-foreground">
                    Export only my leads
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={() => exportMutation.mutate(exportScope)}
                  disabled={exportMutation.isPending}
                  className="flex items-center"
                  data-testid="button-export-csv"
                >
                  {exportMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4 mr-2" />
                  )}
                  Export CSV
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Download Template Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center space-x-3">
                <FileDown className="text-primary text-xl" />
                <CardTitle>Download Template</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                Download a sample CSV template with proper headers and example data to get started.
              </p>
              <Button 
                variant="outline" 
                onClick={downloadTemplate}
                className="flex items-center"
                data-testid="button-download-template"
              >
                <FileDown className="w-4 h-4 mr-2" />
                Download Template
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
