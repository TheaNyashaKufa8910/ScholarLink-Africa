import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ExternalLink, Bookmark, Calendar, DollarSign, MapPin, BookOpen } from "lucide-react";

interface Scholarship {
  id: string;
  title: string;
  provider: string;
  description: string;
  amount: number;
  currency: string;
  deadline: string;
  eligibility_requirements: string;
  application_url: string;
  country_eligibility: string[];
  field_of_study: string[];
  academic_level: string[];
}

const ScholarshipDetail = () => {
  const { id } = useParams();
  const [scholarship, setScholarship] = useState<Scholarship | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchScholarship = async () => {
      const { data } = await supabase
        .from("scholarships")
        .select("*")
        .eq("id", id)
        .single();
      
      setScholarship(data);
      
      // Check if already saved
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: savedData } = await supabase
          .from("saved_scholarships")
          .select("*")
          .eq("user_id", user.id)
          .eq("scholarship_id", id)
          .single();
        
        setSaved(!!savedData);
      }
      
      setLoading(false);
    };

    fetchScholarship();

    // Subscribe to real-time changes for this specific scholarship
    const channel = supabase
      .channel(`scholarship-${id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'scholarships',
          filter: `id=eq.${id}`
        },
        () => {
          // Refetch scholarship when it changes
          fetchScholarship();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const handleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast.error("Please login to save scholarships");
      return;
    }

    if (saved) {
      const { error } = await supabase
        .from("saved_scholarships")
        .delete()
        .eq("user_id", user.id)
        .eq("scholarship_id", id);
      
      if (!error) {
        setSaved(false);
        toast.success("Removed from saved");
      }
    } else {
      const { error } = await supabase
        .from("saved_scholarships")
        .insert({ user_id: user.id, scholarship_id: id });
      
      if (!error) {
        setSaved(true);
        toast.success("Saved to your collection");
      }
    }
  };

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

  if (!scholarship) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="container mx-auto px-4 py-12 text-center">
          <h1 className="text-2xl font-bold mb-4">Scholarship not found</h1>
          <Button asChild>
            <Link to="/scholarships">Browse Scholarships</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-hero">
      <Navigation />
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <Card className="shadow-warm">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-3xl mb-2">{scholarship.title}</CardTitle>
                <p className="text-lg text-muted-foreground">{scholarship.provider}</p>
              </div>
              <Button variant="outline" size="icon" onClick={handleSave}>
                <Bookmark className={`h-5 w-5 ${saved ? "fill-primary" : ""}`} />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Amount and Deadline */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex items-center space-x-3 p-4 rounded-lg bg-gradient-card">
                <DollarSign className="h-6 w-6 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Award Amount</p>
                  <p className="text-2xl font-bold text-primary">
                    {scholarship.currency} {scholarship.amount?.toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-4 rounded-lg bg-gradient-card">
                <Calendar className="h-6 w-6 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Application Deadline</p>
                  <p className="text-lg font-semibold">
                    {new Date(scholarship.deadline).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className="text-xl font-semibold mb-2">About</h3>
              <p className="text-muted-foreground">{scholarship.description}</p>
            </div>

            {/* Eligibility */}
            <div>
              <h3 className="text-xl font-semibold mb-2">Eligibility Requirements</h3>
              <p className="text-muted-foreground whitespace-pre-line">{scholarship.eligibility_requirements}</p>
            </div>

            {/* Details */}
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <div className="flex items-center space-x-2 mb-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  <h4 className="font-semibold">Countries</h4>
                </div>
                <div className="space-y-1">
                  {scholarship.country_eligibility?.slice(0, 3).map((country, idx) => (
                    <p key={idx} className="text-sm text-muted-foreground">{country}</p>
                  ))}
                  {scholarship.country_eligibility?.length > 3 && (
                    <p className="text-sm text-primary">+{scholarship.country_eligibility.length - 3} more</p>
                  )}
                </div>
              </div>
              <div>
                <div className="flex items-center space-x-2 mb-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  <h4 className="font-semibold">Fields of Study</h4>
                </div>
                <div className="space-y-1">
                  {scholarship.field_of_study?.slice(0, 3).map((field, idx) => (
                    <p key={idx} className="text-sm text-muted-foreground">{field}</p>
                  ))}
                  {scholarship.field_of_study?.length > 3 && (
                    <p className="text-sm text-primary">+{scholarship.field_of_study.length - 3} more</p>
                  )}
                </div>
              </div>
              <div>
                <div className="flex items-center space-x-2 mb-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  <h4 className="font-semibold">Academic Level</h4>
                </div>
                <div className="space-y-1">
                  {scholarship.academic_level?.map((level, idx) => (
                    <p key={idx} className="text-sm text-muted-foreground">{level}</p>
                  ))}
                </div>
              </div>
            </div>

            {/* Apply Button */}
            <div className="flex gap-4">
              <Button asChild className="flex-1" size="lg">
                <a href={scholarship.application_url} target="_blank" rel="noopener noreferrer">
                  Apply Now
                  <ExternalLink className="ml-2 h-4 w-4" />
                </a>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/scholarships">Back to Browse</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ScholarshipDetail;