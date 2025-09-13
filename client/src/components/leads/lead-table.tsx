import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Eye, Edit, ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import StatusBadge from "./status-badge";
import TagChip from "./tag-chip";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Buyer, BuyerSearchParams } from "@shared/schema";

interface LeadTableProps {
  data: {
    buyers: Buyer[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  searchParams: BuyerSearchParams;
  onPageChange: (page: number) => void;
  onSortChange: (sortBy: string, sortOrder: "asc" | "desc") => void;
}

export default function LeadTable({ data, searchParams, onPageChange, onSortChange }: LeadTableProps) {
  const { buyers, total, page, pageSize, totalPages } = data;

  const handleSort = (column: string) => {
    const newOrder = searchParams.sortBy === column && searchParams.sortOrder === "asc" ? "desc" : "asc";
    onSortChange(column, newOrder);
  };

  const getSortIcon = (column: string) => {
    if (searchParams.sortBy !== column) return <ArrowUpDown className="w-4 h-4" />;
    return searchParams.sortOrder === "asc" 
      ? <ArrowUp className="w-4 h-4" />
      : <ArrowDown className="w-4 h-4" />;
  };

  const startIndex = (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, total);

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-auto scrollbar-custom">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-muted">
            <TableRow>
              <TableHead 
                className="cursor-pointer select-none"
                onClick={() => handleSort("fullName")}
                data-testid="header-name"
              >
                <div className="flex items-center space-x-1">
                  <span>Name</span>
                  {getSortIcon("fullName")}
                </div>
              </TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>City</TableHead>
              <TableHead>Property</TableHead>
              <TableHead>Budget (₹)</TableHead>
              <TableHead>Timeline</TableHead>
              <TableHead>Status</TableHead>
              <TableHead 
                className="cursor-pointer select-none"
                onClick={() => handleSort("updatedAt")}
                data-testid="header-updated"
              >
                <div className="flex items-center space-x-1">
                  <span>Updated</span>
                  {getSortIcon("updatedAt")}
                </div>
              </TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {buyers.map((buyer) => (
              <TableRow 
                key={buyer.id} 
                className="hover:bg-muted/50 transition-colors"
                data-testid={`row-buyer-${buyer.id}`}
              >
                <TableCell>
                  <div className="flex flex-col">
                    <div className="text-sm font-medium text-foreground" data-testid={`text-name-${buyer.id}`}>
                      {buyer.fullName}
                    </div>
                    {buyer.tags && buyer.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {buyer.tags.slice(0, 2).map((tag, index) => (
                          <TagChip key={index} tag={tag} />
                        ))}
                        {buyer.tags.length > 2 && (
                          <span className="text-xs text-muted-foreground">
                            +{buyer.tags.length - 2} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-sm text-foreground" data-testid={`text-phone-${buyer.id}`}>
                    {buyer.phone}
                  </div>
                  {buyer.email && (
                    <div className="text-sm text-muted-foreground" data-testid={`text-email-${buyer.id}`}>
                      {buyer.email}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <div className="text-sm text-foreground" data-testid={`text-city-${buyer.id}`}>
                    {buyer.city}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-sm text-foreground" data-testid={`text-property-type-${buyer.id}`}>
                    {buyer.propertyType}
                  </div>
                  {buyer.bhk && (
                    <div className="text-sm text-muted-foreground" data-testid={`text-bhk-${buyer.id}`}>
                      {buyer.bhk} BHK
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  {buyer.budgetMin || buyer.budgetMax ? (
                    <div className="text-sm text-foreground font-mono" data-testid={`text-budget-${buyer.id}`}>
                      {buyer.budgetMin && buyer.budgetMax
                        ? `${formatCurrency(buyer.budgetMin)} - ${formatCurrency(buyer.budgetMax)}`
                        : buyer.budgetMin
                        ? `From ${formatCurrency(buyer.budgetMin)}`
                        : `Up to ${formatCurrency(buyer.budgetMax!)}`
                      }
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground">Not specified</div>
                  )}
                </TableCell>
                <TableCell>
                  <div className="text-sm text-foreground" data-testid={`text-timeline-${buyer.id}`}>
                    {buyer.timeline === "0-3m" ? "0-3 months" :
                     buyer.timeline === "3-6m" ? "3-6 months" :
                     buyer.timeline === ">6m" ? ">6 months" :
                     buyer.timeline}
                  </div>
                </TableCell>
                <TableCell>
                  <StatusBadge status={buyer.status} />
                </TableCell>
                <TableCell>
                  <div className="text-sm text-foreground" data-testid={`text-updated-${buyer.id}`}>
                    {formatDate(buyer.updatedAt)}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end space-x-2">
                    <Link href={`/buyers/${buyer.id}`}>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-8 w-8 p-0"
                        data-testid={`button-view-${buyer.id}`}
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link href={`/buyers/${buyer.id}/edit`}>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-8 w-8 p-0"
                        data-testid={`button-edit-${buyer.id}`}
                        title="Edit"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="bg-card border-t border-border px-6 py-3 flex items-center justify-between">
        <div className="flex-1 flex justify-between sm:hidden">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            data-testid="button-prev-mobile"
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            data-testid="button-next-mobile"
          >
            Next
          </Button>
        </div>
        <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted-foreground" data-testid="text-pagination-info">
              Showing <span className="font-medium">{startIndex}</span> to{" "}
              <span className="font-medium">{endIndex}</span> of{" "}
              <span className="font-medium">{total}</span> results
            </p>
          </div>
          <div>
            <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
              <Button
                variant="outline"
                size="sm"
                className="rounded-r-none"
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
                data-testid="button-prev"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              
              {/* Page numbers */}
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const pageNum = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
                const isCurrentPage = pageNum === page;
                
                return (
                  <Button
                    key={pageNum}
                    variant={isCurrentPage ? "default" : "outline"}
                    size="sm"
                    className="rounded-none"
                    onClick={() => onPageChange(pageNum)}
                    data-testid={`button-page-${pageNum}`}
                  >
                    {pageNum}
                  </Button>
                );
              })}
              
              <Button
                variant="outline"
                size="sm"
                className="rounded-l-none"
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages}
                data-testid="button-next"
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}
