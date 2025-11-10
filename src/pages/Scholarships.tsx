import { useEffect, useState } from "react";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";

interface Scholarship {
  id: string;
  title: string;
  provider: string;
  description: string;
  amount: number;
  currency: string;
  deadline: string;
  country_eligibility: string[];
  field_of_study: string[];
}

const Scholarships = () => {
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [filteredScholarships, setFilteredScholarships] = useState<Scholarship[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchScholarships = async () => {
      const { data } = await supabase
        .from("scholarships")
        .select("*")
        .order("deadline", { ascending: true });
      
      setScholarships(data || []);
      setFilteredScholarships(data || []);
      setLoading(false);
    };

    fetchScholarships();

    // Subscribe to real-time changes
    const channel = supabase
      .channel('scholarships-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'scholarships'
        },
        () => {
          // Refetch scholarships when any change occurs
          fetchScholarships();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = scholarships.filter(
        (s) =>
          s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.provider.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredScholarships(filtered);
    } else {
      setFilteredScholarships(scholarships);
    }
  }, [searchQuery, scholarships]);

  return (
    <div className="min-h-screen bg-gradient-hero">
      <Navigation />
      <div className="container mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-4">Browse Scholarships</h1>
          <div className="relative max-w-xl">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search scholarships..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredScholarships.map((scholarship) => (
              <Card key={scholarship.id} className="shadow-card hover:shadow-warm transition-all duration-300 hover:-translate-y-1">
                <CardHeader>
                  <CardTitle className="text-lg">{scholarship.title}</CardTitle>
                  <CardDescription>{scholarship.provider}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
                    {scholarship.description}
                  </p>
                  <div className="space-y-2">
                    <p className="text-2xl font-bold text-primary">
                      {scholarship.currency} {scholarship.amount?.toLocaleString()}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Deadline: {new Date(scholarship.deadline).toLocaleDateString()}
                    </p>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {scholarship.field_of_study?.slice(0, 2).map((field, idx) => (
                        <span key={idx} className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded">
                          {field}
                        </span>
                      ))}
                    </div>
                    <Button asChild className="w-full">
                      <Link to={`/scholarship/${scholarship.id}`}>View Details</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!loading && filteredScholarships.length === 0 && (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground">No scholarships found matching your search.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Scholarships;