import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Edit, Trash2, Loader2, User } from "lucide-react";
import StatusBadge from "@/components/leads/status-badge";
import TagChip from "@/components/leads/tag-chip";
import { formatCurrency, formatDate } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import type { Buyer, BuyerHistory } from "@shared/schema";

export default function LeadDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedStatus, setSelectedStatus] = useState("");

  const { data: buyer, isLoading: buyerLoading } = useQuery<Buyer>({
    queryKey: ["/api/buyers", id],
    enabled: !!id,
  });

  const { data: history } = useQuery<BuyerHistory[]>({
    queryKey: ["/api/buyers", id, "history"],
    enabled: !!id,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (status: string) => {
      const res = await apiRequest("PUT", `/api/buyers/${id}`, {
        status,
        updatedAt: buyer?.updatedAt,
      });
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Status updated successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/buyers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/buyers", id] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update status",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/buyers/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Lead deleted successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/buyers"] });
      setLocation("/");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete lead",
        variant: "destructive",
      });
    },
  });

  const handleUpdateStatus = () => {
    if (selectedStatus && selectedStatus !== buyer?.status) {
      updateStatusMutation.mutate(selectedStatus);
    }
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this lead? This action cannot be undone.")) {
      deleteMutation.mutate();
    }
  };

  if (buyerLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!buyer) {
    return (
      <div className="h-full flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground">Lead not found</p>
            <Link href="/">
              <Button className="mt-4">Go Back</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const canEdit = user?.id === buyer.ownerId;

  return (
    <div className="h-full flex flex-col" data-testid="lead-details-page">
      <header className="bg-card border-b border-border p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" data-testid="button-back">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h2 className="text-2xl font-semibold text-foreground" data-testid="text-buyer-name">
                {buyer.fullName}
              </h2>
              <div className="flex items-center space-x-4 mt-1">
                <StatusBadge status={buyer.status} />
                <p className="text-muted-foreground" data-testid="text-updated-at">
                  Updated {formatDate(buyer.updatedAt)}
                </p>
              </div>
            </div>
          </div>
          {canEdit && (
            <div className="flex space-x-2">
              <Link href={`/buyers/${buyer.id}/edit`}>
                <Button data-testid="button-edit">
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </Button>
              </Link>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
                data-testid="button-delete"
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4 mr-2" />
                )}
                Delete
              </Button>
            </div>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Details */}
            <div className="lg:col-span-2 space-y-6">
              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Contact Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground">Full Name</dt>
                      <dd className="text-sm text-foreground mt-1" data-testid="text-contact-name">
                        {buyer.fullName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground">Email</dt>
                      <dd className="text-sm text-foreground mt-1" data-testid="text-contact-email">
                        {buyer.email || "Not provided"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground">Phone</dt>
                      <dd className="text-sm text-foreground mt-1" data-testid="text-contact-phone">
                        {buyer.phone}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground">City</dt>
                      <dd className="text-sm text-foreground mt-1" data-testid="text-contact-city">
                        {buyer.city}
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>

              {/* Property Requirements */}
              <Card>
                <CardHeader>
                  <CardTitle>Property Requirements</CardTitle>
                </CardHeader>
                <CardContent>
                  <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground">Property Type</dt>
                      <dd className="text-sm text-foreground mt-1" data-testid="text-property-type">
                        {buyer.propertyType}
                      </dd>
                    </div>
                    {buyer.bhk && (
                      <div>
                        <dt className="text-sm font-medium text-muted-foreground">BHK</dt>
                        <dd className="text-sm text-foreground mt-1" data-testid="text-bhk">
                          {buyer.bhk} BHK
                        </dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground">Purpose</dt>
                      <dd className="text-sm text-foreground mt-1" data-testid="text-purpose">
                        {buyer.purpose}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground">Timeline</dt>
                      <dd className="text-sm text-foreground mt-1" data-testid="text-timeline">
                        {buyer.timeline === "0-3m" ? "0-3 months" :
                         buyer.timeline === "3-6m" ? "3-6 months" :
                         buyer.timeline === ">6m" ? ">6 months" :
                         buyer.timeline}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground">Budget Range</dt>
                      <dd className="text-sm text-foreground mt-1 font-mono" data-testid="text-budget">
                        {buyer.budgetMin || buyer.budgetMax ? (
                          buyer.budgetMin && buyer.budgetMax
                            ? `${formatCurrency(buyer.budgetMin)} - ${formatCurrency(buyer.budgetMax)}`
                            : buyer.budgetMin
                            ? `From ${formatCurrency(buyer.budgetMin)}`
                            : `Up to ${formatCurrency(buyer.budgetMax!)}`
                        ) : (
                          "Not specified"
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground">Source</dt>
                      <dd className="text-sm text-foreground mt-1" data-testid="text-source">
                        {buyer.source}
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>

              {/* Tags and Notes */}
              <Card>
                <CardHeader>
                  <CardTitle>Additional Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground mb-2">Tags</dt>
                      <dd className="flex flex-wrap gap-2" data-testid="div-tags">
                        {buyer.tags && buyer.tags.length > 0 ? (
                          buyer.tags.map((tag, index) => (
                            <TagChip key={index} tag={tag} />
                          ))
                        ) : (
                          <span className="text-sm text-muted-foreground">No tags</span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground mb-2">Notes</dt>
                      <dd className="text-sm text-foreground leading-relaxed" data-testid="text-notes">
                        {buyer.notes || "No notes provided"}
                      </dd>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Quick Actions */}
              {canEdit && (
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <Select 
                        value={selectedStatus || buyer.status} 
                        onValueChange={setSelectedStatus}
                      >
                        <SelectTrigger data-testid="select-status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="New">New</SelectItem>
                          <SelectItem value="Qualified">Qualified</SelectItem>
                          <SelectItem value="Contacted">Contacted</SelectItem>
                          <SelectItem value="Visited">Visited</SelectItem>
                          <SelectItem value="Negotiation">Negotiation</SelectItem>
                          <SelectItem value="Converted">Converted</SelectItem>
                          <SelectItem value="Dropped">Dropped</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        className="w-full"
                        onClick={handleUpdateStatus}
                        disabled={updateStatusMutation.isPending || !selectedStatus || selectedStatus === buyer.status}
                        data-testid="button-update-status"
                      >
                        {updateStatusMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Update Status
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Recent History */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Changes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4" data-testid="div-history">
                    {history && history.length > 0 ? (
                      history.slice(0, 5).map((entry, index) => (
                        <div key={entry.id} className="border-l-2 border-primary pl-4">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-foreground">
                              {(entry.diff as any)?.action === "created" ? "Lead created" :
                               (entry.diff as any)?.action === "imported" ? "Lead imported" :
                               "Lead updated"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(entry.changedAt)}
                            </p>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Changed by {entry.changedBy}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No history available</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Owner Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Lead Owner</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-primary-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground" data-testid="text-owner">
                        {buyer.ownerId === user?.id ? "You" : "Another agent"}
                      </p>
                      <p className="text-xs text-muted-foreground">Lead owner</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
