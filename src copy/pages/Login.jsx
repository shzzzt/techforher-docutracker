import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2 } from "lucide-react";

const SECTION_LABELS = {
  GENERAL: "General",
  COMMS: "Communications / Records",
  PROCUREMENT: "Procurement / Releasing",
  MOBILIZATION: "Mobilization",
};

export default function Login() {
  const navigate = useNavigate();
  const [sectionFilter, setSectionFilter] = useState("all");

  const { data: users = [] } = useQuery({
    queryKey: ["login-users"],
    queryFn: () => base44.entities.User.list("full_name", 200),
  });

  const visibleUsers = useMemo(() => {
    if (sectionFilter === "all") return users;
    return users.filter((user) => (user.section || "GENERAL") === sectionFilter);
  }, [users, sectionFilter]);

  const handleSignIn = async (email) => {
    await base44.auth.loginAs(email);
    navigate("/");
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="w-full max-w-4xl">
        <CardHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-primary" />
            </div>
            <CardTitle className="text-2xl">Sign in by Section / Role</CardTitle>
          </div>
          <p className="text-sm text-muted-foreground">
            Select a section, then sign in as the account for your role.
          </p>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="max-w-sm">
            <Select value={sectionFilter} onValueChange={setSectionFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by section" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sections</SelectItem>
                <SelectItem value="GENERAL">General</SelectItem>
                <SelectItem value="COMMS">Communications / Records</SelectItem>
                <SelectItem value="PROCUREMENT">Procurement / Releasing</SelectItem>
                <SelectItem value="MOBILIZATION">Mobilization</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {visibleUsers.map((user) => (
              <div key={user.id} className="border rounded-lg p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm">{user.full_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(SECTION_LABELS[user.section] || user.section || "General")} • {user.role}
                  </p>
                </div>
                <Button size="sm" onClick={() => handleSignIn(user.email)}>
                  Sign In
                </Button>
              </div>
            ))}
          </div>

          {visibleUsers.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">No accounts found for this section.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
