import { PRDForm } from '@/components/PRDForm';
import { Sparkles, Zap, Shield, BarChart3 } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-[var(--primary)]/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[var(--accent)]/20 rounded-full blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          {/* Header */}
          <div className="text-center mb-12 animate-slide-up">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--primary)]/10 border border-[var(--primary)]/20 mb-6">
              <Sparkles className="w-4 h-4 text-[var(--primary)]" />
              <span className="text-sm font-medium text-[var(--primary)]">
                Multi-Agent AI Pipeline
              </span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6">
              Transform PRDs into
              <span className="gradient-text block mt-2">Polished Blog Posts</span>
            </h1>
            
            <p className="text-lg text-[var(--muted-foreground)] max-w-2xl mx-auto">
              Powered by 4 specialized AI agents working together: Research, Write, 
              Fact-Check, and Polish. Production-grade content generation with full 
              transparency and metrics.
            </p>
          </div>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {[
              {
                icon: Zap,
                title: 'Multi-Agent Pipeline',
                description: '4 specialized agents collaborate to create high-quality content with automatic rollback on errors.',
              },
              {
                icon: Shield,
                title: 'Built-in Fact-Checking',
                description: 'Every claim is verified against source materials. Failed checks trigger automatic rewrites.',
              },
              {
                icon: BarChart3,
                title: 'Quality Metrics',
                description: 'AI-powered rubric scoring on accuracy, clarity, completeness, and style.',
              },
            ].map((feature, index) => (
              <div 
                key={feature.title}
                className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] card-hover animate-slide-up"
                style={{ animationDelay: `${0.1 + index * 0.1}s` }}
              >
                <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-semibold text-lg mb-2 text-[var(--foreground)]">
                  {feature.title}
                </h3>
                <p className="text-[var(--muted-foreground)] text-sm">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>

          {/* Form */}
          <div 
            className="p-8 rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl animate-slide-up"
            style={{ animationDelay: '0.4s' }}
          >
            <PRDForm />
          </div>
        </div>
      </section>
    </div>
  );
}
