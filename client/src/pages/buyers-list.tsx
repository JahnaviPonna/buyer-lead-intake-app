import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, FileDown, Upload, Search, Loader2, Users } from "lucide-react";
import LeadTable from "@/components/leads/lead-table";
import { useDebounce } from "@/hooks/use-debounce";
import type { BuyerSearchParams } from "@shared/schema";

export default function BuyersListPage() {
  const [searchParams, setSearchParams] = useState<BuyerSearchParams>({
    page: 1,
    search: "",
    city: "",
    propertyType: "",
    status: "",
    timeline: "",
    sortBy: "updatedAt",
    sortOrder: "desc",
  });

  const debouncedSearch = useDebounce(searchParams.search || "", 500);

  const { data: buyersData, isLoading, error } = useQuery({
    queryKey: ["/api/buyers", { ...searchParams, search: debouncedSearch }],
    staleTime: 30000, // 30 seconds
  });

  const updateSearchParams = (updates: Partial<BuyerSearchParams>) => {
    setSearchParams(prev => ({ ...prev, ...updates, page: 1 }));
  };

  const handlePageChange = (page: number) => {
    setSearchParams(prev => ({ ...prev, page }));
  };

  if (error) {
    return (
      <div className="h-full flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <p className="text-destructive">Failed to load buyers. Please try again.</p>
            <Button 
              className="mt-4" 
              onClick={() => window.location.reload()}
              data-testid="button-retry"
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col" data-testid="buyers-list-page">
      {/* Header */}
      <header className="bg-card border-b border-border p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div>
            <h2 className="text-2xl font-semibold text-foreground" data-testid="text-page-title">
              Buyer Leads
            </h2>
            <p className="text-muted-foreground">
              Manage and track your real estate leads
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
            <Link href="/buyers/new">
              <Button className="flex items-center justify-center" data-testid="button-add-lead">
                <Plus className="w-4 h-4 mr-2" />
                Add New Lead
              </Button>
            </Link>
            <Link href="/import">
              <Button variant="secondary" className="flex items-center justify-center" data-testid="button-import">
                <Upload className="w-4 h-4 mr-2" />
                Import CSV
              </Button>
            </Link>
            <Button variant="outline" className="flex items-center justify-center" data-testid="button-export">
              <FileDown className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                type="text"
                placeholder="Search by name, phone, or email..."
                value={searchParams.search || ""}
                onChange={(e) => updateSearchParams({ search: e.target.value })}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
          </div>
          
          <Select value={searchParams.city || "all"} onValueChange={(value) => updateSearchParams({ city: value === "all" ? "" : value })}>
            <SelectTrigger data-testid="select-city">
              <SelectValue placeholder="All Cities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Cities</SelectItem>
              <SelectItem value="Chandigarh">Chandigarh</SelectItem>
              <SelectItem value="Mohali">Mohali</SelectItem>
              <SelectItem value="Zirakpur">Zirakpur</SelectItem>
              <SelectItem value="Panchkula">Panchkula</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>

          <Select value={searchParams.propertyType || "all"} onValueChange={(value) => updateSearchParams({ propertyType: value === "all" ? "" : value })}>
            <SelectTrigger data-testid="select-property-type">
              <SelectValue placeholder="All Property Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Property Types</SelectItem>
              <SelectItem value="Apartment">Apartment</SelectItem>
              <SelectItem value="Villa">Villa</SelectItem>
              <SelectItem value="Plot">Plot</SelectItem>
              <SelectItem value="Office">Office</SelectItem>
              <SelectItem value="Retail">Retail</SelectItem>
            </SelectContent>
          </Select>

          <Select value={searchParams.status || "all"} onValueChange={(value) => updateSearchParams({ status: value === "all" ? "" : value })}>
            <SelectTrigger data-testid="select-status">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="New">New</SelectItem>
              <SelectItem value="Qualified">Qualified</SelectItem>
              <SelectItem value="Contacted">Contacted</SelectItem>
              <SelectItem value="Visited">Visited</SelectItem>
              <SelectItem value="Negotiation">Negotiation</SelectItem>
              <SelectItem value="Converted">Converted</SelectItem>
              <SelectItem value="Dropped">Dropped</SelectItem>
            </SelectContent>
          </Select>

          <Select value={searchParams.timeline || "all"} onValueChange={(value) => updateSearchParams({ timeline: value === "all" ? "" : value })}>
            <SelectTrigger data-testid="select-timeline">
              <SelectValue placeholder="All Timelines" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Timelines</SelectItem>
              <SelectItem value="0-3m">0-3 months</SelectItem>
              <SelectItem value="3-6m">3-6 months</SelectItem>
              <SelectItem value=">6m">&gt;6 months</SelectItem>
              <SelectItem value="Exploring">Exploring</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {isLoading ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : buyersData?.buyers.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <Card className="w-full max-w-md mx-4">
              <CardContent className="pt-6 text-center space-y-4">
                <div className="w-16 h-16 bg-muted rounded-full mx-auto flex items-center justify-center">
                  <Users className="w-8 h-8 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-foreground">No leads found</h3>
                  <p className="text-muted-foreground">
                    {searchParams.search || searchParams.city || searchParams.propertyType || searchParams.status || searchParams.timeline
                      ? "Try adjusting your search filters"
                      : "Create your first lead to get started"
                    }
                  </p>
                </div>
                <div className="space-x-2">
                  {(searchParams.search || searchParams.city || searchParams.propertyType || searchParams.status || searchParams.timeline) && (
                    <Button 
                      variant="outline" 
                      onClick={() => setSearchParams({ page: 1, sortBy: "updatedAt", sortOrder: "desc" })}
                      data-testid="button-clear-filters"
                    >
                      Clear Filters
                    </Button>
                  )}
                  <Link href="/buyers/new">
                    <Button data-testid="button-create-first-lead">
                      <Plus className="w-4 h-4 mr-2" />
                      Create Lead
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <LeadTable
            data={buyersData}
            searchParams={searchParams}
            onPageChange={handlePageChange}
            onSortChange={(sortBy, sortOrder) => updateSearchParams({ sortBy, sortOrder })}
          />
        )}
      </div>
    </div>
  );
}
