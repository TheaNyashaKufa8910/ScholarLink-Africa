import { useEffect, useState } from "react";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { Sparkles, BookOpen, Calendar } from "lucide-react";

interface Scholarship {
  id: string;
  title: string;
  provider: string;
  amount: number;
  currency: string;
  deadline: string;
}

const Dashboard = () => {
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      // Get user profile
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        setProfile(profileData);
      }

      // Get scholarships
      const { data: scholarshipsData } = await supabase
        .from("scholarships")
        .select("*")
        .order("deadline", { ascending: true })
        .limit(6);
      
      setScholarships(scholarshipsData || []);
      setLoading(false);
    };

    fetchData();

    // Subscribe to real-time changes
    const channel = supabase
      .channel('dashboard-scholarships')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'scholarships'
        },
        () => {
          // Refetch scholarships when any change occurs
          fetchData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="container mx-auto px-4 py-12 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-hero">
      <Navigation />
      <div className="container mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">
            Welcome back, {profile?.full_name || "Student"}!
          </h1>
          <p className="text-lg text-muted-foreground">
            Here are your personalized scholarship recommendations
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Available Scholarships</CardTitle>
              <BookOpen className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{scholarships.length}+</div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">AI Matches</CardTitle>
              <Sparkles className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Active</div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Upcoming Deadlines</CardTitle>
              <Calendar className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{scholarships.filter(s => new Date(s.deadline) > new Date()).length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Recommended Scholarships */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">Recommended for You</h2>
            <Button asChild variant="outline">
              <Link to="/scholarships">View All</Link>
            </Button>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {scholarships.map((scholarship) => (
              <Card key={scholarship.id} className="shadow-card hover:shadow-warm transition-all duration-300 hover:-translate-y-1">
                <CardHeader>
                  <CardTitle className="text-lg">{scholarship.title}</CardTitle>
                  <CardDescription>{scholarship.provider}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-2xl font-bold text-primary">
                      {scholarship.currency} {scholarship.amount?.toLocaleString()}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Deadline: {new Date(scholarship.deadline).toLocaleDateString()}
                    </p>
                    <Button asChild className="w-full">
                      <Link to={`/scholarship/${scholarship.id}`}>View Details</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;