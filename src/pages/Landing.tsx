import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { GraduationCap, Sparkles, Search, FileText } from "lucide-react";
import heroImage from "@/assets/hero-education.jpg";

const Landing = () => {
  return (
    <div className="min-h-screen bg-gradient-hero">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6 animate-fade-in">
              <h1 className="text-4xl md:text-6xl font-bold leading-tight">
                Connecting ambition with opportunity —{" "}
                <span className="text-transparent bg-gradient-sunrise bg-clip-text">
                   your path to success starts here

                </span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground">
                ScholarLink Africa connects African students with scholarship opportunities tailored to their academic goals and interests.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button asChild size="lg" className="shadow-warm hover:scale-105 transition-transform">
                  <Link to="/signup">Get Started Free</Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link to="/login">Sign In</Link>
                </Button>
              </div>
            </div>
            <div className="relative">
              <img 
                src={heroImage} 
                alt="African students celebrating academic success" 
                className="rounded-2xl shadow-warm w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-background">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            Smart Features for Your Success
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Sparkles className="h-8 w-8" />}
              title="AI-Powered Matching"
              description="Get personalized scholarship recommendations based on your academic profile and goals."
            />
            <FeatureCard
              icon={<Search className="h-8 w-8" />}
              title="Comprehensive Database"
              description="Access thousands of global and local scholarship opportunities in one place."
            />
            <FeatureCard
              icon={<FileText className="h-8 w-8" />}
              title="Essay Assistance"
              description="AI-powered tools to help you write compelling scholarship application essays."
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-sunrise text-primary-foreground">
        <div className="container mx-auto px-4 text-center">
          <GraduationCap className="h-16 w-16 mx-auto mb-6" />
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to Find Your Perfect Scholarship?
          </h2>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of African students achieving their academic dreams.
          </p>
          <Button asChild size="lg" variant="secondary" className="shadow-warm">
            <Link to="/signup">Start Your Journey</Link>
          </Button>
        </div>
      </section>
    </div>
  );
};

const FeatureCard = ({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) => (
  <div className="p-6 rounded-xl bg-gradient-card shadow-card hover:shadow-warm transition-all duration-300 hover:-translate-y-1">
    <div className="text-primary mb-4">{icon}</div>
    <h3 className="text-xl font-semibold mb-2">{title}</h3>
    <p className="text-muted-foreground">{description}</p>
  </div>
);

export default Landing;