import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2 } from "lucide-react";
import { insertBuyerSchema, type InsertBuyer } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function CreateLeadPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showBHK, setShowBHK] = useState(false);

  const form = useForm<InsertBuyer>({
    resolver: zodResolver(insertBuyerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      city: undefined,
      propertyType: undefined,
      bhk: undefined,
      purpose: undefined,
      budgetMin: undefined,
      budgetMax: undefined,
      timeline: undefined,
      source: undefined,
      notes: "",
      tags: [],
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertBuyer) => {
      const res = await apiRequest("POST", "/api/buyers", data);
      return await res.json();
    },
    onSuccess: (buyer) => {
      toast({
        title: "Success",
        description: "Lead created successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/buyers"] });
      setLocation(`/buyers/${buyer.id}`);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create lead",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: InsertBuyer) => {
    // Process tags from string to array
    const processedData = {
      ...data,
      tags: typeof data.tags === 'string' 
        ? data.tags.split(',').map(tag => tag.trim()).filter(Boolean)
        : data.tags || [],
    };

    createMutation.mutate(processedData);
  };

  const handlePropertyTypeChange = (value: string) => {
    form.setValue("propertyType", value as any);
    const needsBHK = value === "Apartment" || value === "Villa";
    setShowBHK(needsBHK);
    
    if (!needsBHK) {
      form.setValue("bhk", undefined);
    }
  };

  return (
    <div className="h-full flex flex-col" data-testid="create-lead-page">
      <header className="bg-card border-b border-border p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/">
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 w-8 p-0"
                data-testid="button-back"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h2 className="text-2xl font-semibold text-foreground" data-testid="text-page-title">
                Add New Lead
              </h2>
              <p className="text-muted-foreground">Create a new buyer lead record</p>
            </div>
          </div>
          <Link href="/">
            <Button variant="outline" data-testid="button-cancel">
              Cancel
            </Button>
          </Link>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-6">
        <form onSubmit={form.handleSubmit(handleSubmit)} className="max-w-4xl mx-auto space-y-8">
          {/* Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="fullName">
                    Full Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="fullName"
                    {...form.register("fullName")}
                    placeholder="Enter full name (2-80 characters)"
                    data-testid="input-full-name"
                  />
                  {form.formState.errors.fullName && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.fullName.message}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">Minimum 2 characters required</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    {...form.register("email")}
                    placeholder="contact@example.com"
                    data-testid="input-email"
                  />
                  {form.formState.errors.email && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">
                    Phone Number <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    {...form.register("phone")}
                    placeholder="+91 98765 43210"
                    data-testid="input-phone"
                  />
                  {form.formState.errors.phone && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.phone.message}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">10-15 digits required</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city">
                    City <span className="text-destructive">*</span>
                  </Label>
                  <Select onValueChange={(value) => form.setValue("city", value as any)}>
                    <SelectTrigger data-testid="select-city">
                      <SelectValue placeholder="Select City" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Chandigarh">Chandigarh</SelectItem>
                      <SelectItem value="Mohali">Mohali</SelectItem>
                      <SelectItem value="Zirakpur">Zirakpur</SelectItem>
                      <SelectItem value="Panchkula">Panchkula</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  {form.formState.errors.city && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.city.message}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Property Requirements */}
          <Card>
            <CardHeader>
              <CardTitle>Property Requirements</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="propertyType">
                    Property Type <span className="text-destructive">*</span>
                  </Label>
                  <Select onValueChange={handlePropertyTypeChange}>
                    <SelectTrigger data-testid="select-property-type">
                      <SelectValue placeholder="Select Property Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Apartment">Apartment</SelectItem>
                      <SelectItem value="Villa">Villa</SelectItem>
                      <SelectItem value="Plot">Plot</SelectItem>
                      <SelectItem value="Office">Office</SelectItem>
                      <SelectItem value="Retail">Retail</SelectItem>
                    </SelectContent>
                  </Select>
                  {form.formState.errors.propertyType && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.propertyType.message}
                    </p>
                  )}
                </div>

                {showBHK && (
                  <div className="space-y-2">
                    <Label htmlFor="bhk">
                      BHK <span className="text-destructive">*</span>
                    </Label>
                    <Select onValueChange={(value) => form.setValue("bhk", value as any)}>
                      <SelectTrigger data-testid="select-bhk">
                        <SelectValue placeholder="Select BHK" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Studio">Studio</SelectItem>
                        <SelectItem value="1">1 BHK</SelectItem>
                        <SelectItem value="2">2 BHK</SelectItem>
                        <SelectItem value="3">3 BHK</SelectItem>
                        <SelectItem value="4">4 BHK</SelectItem>
                      </SelectContent>
                    </Select>
                    {form.formState.errors.bhk && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.bhk.message}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="purpose">
                    Purpose <span className="text-destructive">*</span>
                  </Label>
                  <Select onValueChange={(value) => form.setValue("purpose", value as any)}>
                    <SelectTrigger data-testid="select-purpose">
                      <SelectValue placeholder="Select Purpose" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Buy">Buy</SelectItem>
                      <SelectItem value="Rent">Rent</SelectItem>
                    </SelectContent>
                  </Select>
                  {form.formState.errors.purpose && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.purpose.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timeline">
                    Timeline <span className="text-destructive">*</span>
                  </Label>
                  <Select onValueChange={(value) => form.setValue("timeline", value as any)}>
                    <SelectTrigger data-testid="select-timeline">
                      <SelectValue placeholder="Select Timeline" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0-3m">0-3 months</SelectItem>
                      <SelectItem value="3-6m">3-6 months</SelectItem>
                      <SelectItem value=">6m">&gt;6 months</SelectItem>
                      <SelectItem value="Exploring">Exploring</SelectItem>
                    </SelectContent>
                  </Select>
                  {form.formState.errors.timeline && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.timeline.message}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Budget Information */}
          <Card>
            <CardHeader>
              <CardTitle>Budget Range</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="budgetMin">Minimum Budget (₹)</Label>
                  <Input
                    id="budgetMin"
                    type="number"
                    {...form.register("budgetMin", { valueAsNumber: true })}
                    placeholder="5000000"
                    min="0"
                    data-testid="input-budget-min"
                  />
                  {form.formState.errors.budgetMin && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.budgetMin.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="budgetMax">Maximum Budget (₹)</Label>
                  <Input
                    id="budgetMax"
                    type="number"
                    {...form.register("budgetMax", { valueAsNumber: true })}
                    placeholder="7500000"
                    min="0"
                    data-testid="input-budget-max"
                  />
                  {form.formState.errors.budgetMax && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.budgetMax.message}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Must be greater than or equal to minimum budget
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Additional Information */}
          <Card>
            <CardHeader>
              <CardTitle>Additional Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="source">
                    Source <span className="text-destructive">*</span>
                  </Label>
                  <Select onValueChange={(value) => form.setValue("source", value as any)}>
                    <SelectTrigger data-testid="select-source">
                      <SelectValue placeholder="Select Source" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Website">Website</SelectItem>
                      <SelectItem value="Referral">Referral</SelectItem>
                      <SelectItem value="Walk-in">Walk-in</SelectItem>
                      <SelectItem value="Call">Call</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  {form.formState.errors.source && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.source.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tags">Tags</Label>
                  <Input
                    id="tags"
                    {...form.register("tags" as any)}
                    placeholder="hot lead, referral, first time buyer (comma separated)"
                    data-testid="input-tags"
                  />
                  <p className="text-xs text-muted-foreground">
                    Separate multiple tags with commas
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    {...form.register("notes")}
                    rows={4}
                    maxLength={1000}
                    placeholder="Additional notes about the lead..."
                    className="resize-none"
                    data-testid="textarea-notes"
                  />
                  {form.formState.errors.notes && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.notes.message}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">Maximum 1000 characters</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4 pb-6">
            <Link href="/">
              <Button type="button" variant="outline" data-testid="button-cancel-form">
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              data-testid="button-create-lead"
            >
              {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Lead
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
