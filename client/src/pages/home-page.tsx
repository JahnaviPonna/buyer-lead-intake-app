import { Switch, Route } from "wouter";
import Sidebar from "@/components/layout/sidebar";
import BuyersListPage from "@/pages/buyers-list";
import CreateLeadPage from "@/pages/create-lead";
import LeadDetailsPage from "@/pages/lead-details";
import ImportExportPage from "@/pages/import-export";

export default function HomePage() {
  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <Switch>
          <Route path="/" component={BuyersListPage} />
          <Route path="/buyers/new" component={CreateLeadPage} />
          <Route path="/buyers/:id" component={LeadDetailsPage} />
          <Route path="/import" component={ImportExportPage} />
          <Route>
            <BuyersListPage />
          </Route>
        </Switch>
      </main>
    </div>
  );
}
