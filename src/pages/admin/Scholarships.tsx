import { useEffect, useState } from "react";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useNavigate } from "react-router-dom";

const AdminScholarships = () => {
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const navigate = useNavigate();
  const [scholarships, setScholarships] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    provider: "",
    description: "",
    amount: "",
    currency: "USD",
    deadline: "",
    eligibility_requirements: "",
    application_url: "",
    country_eligibility: "",
    field_of_study: "",
    academic_level: ""
  });

  useEffect(() => {
    if (!adminLoading && !isAdmin) {
      navigate("/dashboard");
      toast.error("Access denied");
    }
  }, [isAdmin, adminLoading, navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchScholarships();
    }
  }, [isAdmin]);

  const fetchScholarships = async () => {
    const { data } = await supabase
      .from("scholarships")
      .select("*")
      .order("created_at", { ascending: false });
    
    setScholarships(data || []);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const scholarshipData = {
      ...formData,
      amount: parseFloat(formData.amount),
      country_eligibility: formData.country_eligibility.split(",").map(s => s.trim()),
      field_of_study: formData.field_of_study.split(",").map(s => s.trim()),
      academic_level: formData.academic_level.split(",").map(s => s.trim()),
    };

    if (editingId) {
      const { error } = await supabase
        .from("scholarships")
        .update(scholarshipData)
        .eq("id", editingId);

      if (error) {
        toast.error("Failed to update scholarship");
      } else {
        toast.success("Scholarship updated successfully");
        // Trigger AI matching for updated scholarship
        await supabase.functions.invoke('match-scholarships', {
          body: { scholarshipId: editingId }
        });
      }
    } else {
      const { data, error } = await supabase
        .from("scholarships")
        .insert([scholarshipData])
        .select()
        .single();

      if (error) {
        toast.error("Failed to create scholarship");
      } else {
        toast.success("Scholarship created successfully");
        // Trigger AI matching for new scholarship
        await supabase.functions.invoke('match-scholarships', {
          body: { scholarshipId: data.id }
        });
      }
    }

    resetForm();
    fetchScholarships();
  };

  const handleEdit = (scholarship: any) => {
    setEditingId(scholarship.id);
    setFormData({
      title: scholarship.title,
      provider: scholarship.provider,
      description: scholarship.description || "",
      amount: scholarship.amount?.toString() || "",
      currency: scholarship.currency || "USD",
      deadline: scholarship.deadline || "",
      eligibility_requirements: scholarship.eligibility_requirements || "",
      application_url: scholarship.application_url || "",
      country_eligibility: scholarship.country_eligibility?.join(", ") || "",
      field_of_study: scholarship.field_of_study?.join(", ") || "",
      academic_level: scholarship.academic_level?.join(", ") || ""
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this scholarship?")) return;

    const { error } = await supabase
      .from("scholarships")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("Failed to delete scholarship");
    } else {
      toast.success("Scholarship deleted successfully");
      fetchScholarships();
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      title: "",
      provider: "",
      description: "",
      amount: "",
      currency: "USD",
      deadline: "",
      eligibility_requirements: "",
      application_url: "",
      country_eligibility: "",
      field_of_study: "",
      academic_level: ""
    });
  };

  if (adminLoading || !isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-hero">
      <Navigation />
      <div className="container mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-8">Manage Scholarships</h1>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Form */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>{editingId ? "Edit" : "Add"} Scholarship</CardTitle>
              <CardDescription>
                {editingId ? "Update scholarship details" : "Create a new scholarship opportunity"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="title">Title*</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="provider">Provider*</Label>
                  <Input
                    id="provider"
                    value={formData.provider}
                    onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="amount">Amount</Label>
                    <Input
                      id="amount"
                      type="number"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="currency">Currency</Label>
                    <Input
                      id="currency"
                      value={formData.currency}
                      onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="deadline">Deadline</Label>
                  <Input
                    id="deadline"
                    type="date"
                    value={formData.deadline}
                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="application_url">Application URL</Label>
                  <Input
                    id="application_url"
                    type="url"
                    value={formData.application_url}
                    onChange={(e) => setFormData({ ...formData, application_url: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="country_eligibility">Countries (comma-separated)</Label>
                  <Input
                    id="country_eligibility"
                    value={formData.country_eligibility}
                    onChange={(e) => setFormData({ ...formData, country_eligibility: e.target.value })}
                    placeholder="Kenya, Nigeria, Ghana"
                  />
                </div>
                <div>
                  <Label htmlFor="field_of_study">Fields of Study (comma-separated)</Label>
                  <Input
                    id="field_of_study"
                    value={formData.field_of_study}
                    onChange={(e) => setFormData({ ...formData, field_of_study: e.target.value })}
                    placeholder="Engineering, Medicine, Business"
                  />
                </div>
                <div>
                  <Label htmlFor="academic_level">Academic Levels (comma-separated)</Label>
                  <Input
                    id="academic_level"
                    value={formData.academic_level}
                    onChange={(e) => setFormData({ ...formData, academic_level: e.target.value })}
                    placeholder="Undergraduate, Graduate, PhD"
                  />
                </div>
                <div>
                  <Label htmlFor="eligibility">Eligibility Requirements</Label>
                  <Textarea
                    id="eligibility"
                    value={formData.eligibility_requirements}
                    onChange={(e) => setFormData({ ...formData, eligibility_requirements: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" className="flex-1">
                    <Plus className="mr-2 h-4 w-4" />
                    {editingId ? "Update" : "Create"}
                  </Button>
                  {editingId && (
                    <Button type="button" variant="outline" onClick={resetForm}>
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          {/* List */}
          <div className="lg:col-span-2 space-y-4">
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            ) : (
              scholarships.map((scholarship) => (
                <Card key={scholarship.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-xl">{scholarship.title}</CardTitle>
                        <CardDescription>{scholarship.provider}</CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleEdit(scholarship)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDelete(scholarship.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-lg font-bold text-primary mb-2">
                      {scholarship.currency} {scholarship.amount?.toLocaleString()}
                    </p>
                    <p className="text-sm text-muted-foreground mb-2">
                      Deadline: {new Date(scholarship.deadline).toLocaleDateString()}
                    </p>
                    <p className="text-sm line-clamp-2">{scholarship.description}</p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminScholarships;
