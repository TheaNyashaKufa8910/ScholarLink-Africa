import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { GraduationCap, LogOut, User, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { NotificationsDropdown } from "./NotificationsDropdown";
import { useIsAdmin } from "@/hooks/useIsAdmin";

export const Navigation = () => {
  const navigate = useNavigate();
  const { isAdmin } = useIsAdmin();

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Logged out successfully");
      navigate("/");
    }
  };

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <Link to="/dashboard" className="flex items-center space-x-2 text-primary">
            <GraduationCap className="h-8 w-8" />
            <span className="font-bold text-xl">ScholarLink Africa</span>
          </Link>
          <div className="flex items-center space-x-4">
            <Button asChild variant="ghost">
              <Link to="/dashboard">Dashboard</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link to="/scholarships">Browse</Link>
            </Button>
            {isAdmin && (
              <>
                <Button asChild variant="ghost">
                  <Link to="/admin/scholarships">
                    <Shield className="h-4 w-4 mr-2" />
                    Admin
                  </Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link to="/admin/users">Users</Link>
                </Button>
              </>
            )}
            <NotificationsDropdown />
            <Button asChild variant="ghost">
              <Link to="/profile">
                <User className="h-4 w-4 mr-2" />
                Profile
              </Link>
            </Button>
            <Button variant="ghost" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};