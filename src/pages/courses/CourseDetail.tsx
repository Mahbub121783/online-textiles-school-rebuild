import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, Clock, Users, Play, Lock, ChevronDown, ChevronUp, ShoppingCart, Award, Smartphone, Download, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCartStore } from '@/stores/cartStore';
import SEOHead from '@/components/SEOHead';
import UtilityBar from '@/components/layout/UtilityBar';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import BottomNav from '@/components/layout/BottomNav';

const COURSE = {
  id: '1', title: 'Introduction to Spinning Technology', slug: 'intro-spinning',
  description: 'A comprehensive course covering the fundamentals of spinning technology in the textile industry. Learn about fiber preparation, drafting systems, ring spinning, rotor spinning, and quality control measures used in modern spinning mills.',
  shortDescription: 'Master the fundamentals of textile spinning technology with hands-on examples.',
  category: 'Spinning', instructor: 'Dr. Mahbub Rahman', instructorBio: 'Professor of Textile Engineering at BUTEX with 15+ years of experience in spinning technology research and industry consulting.',
  price: 1500, discount_price: 999, rating: 4.8, ratingCount: 89, students: 234, duration: '12h 30m', lessons: 45, difficulty: 'Beginner', language: 'English', updatedAt: 'March 2026',
  sections: [
    { title: 'Introduction to Spinning', lessons: [
      { title: 'History of Spinning', duration: '15 min', type: 'video', preview: true },
      { title: 'Types of Spinning Systems', duration: '20 min', type: 'video', preview: false },
      { title: 'Introduction Quiz', duration: '10 min', type: 'quiz', preview: false },
    ]},
    { title: 'Fiber Preparation', lessons: [
      { title: 'Blow Room Operations', duration: '25 min', type: 'video', preview: false },
      { title: 'Carding Process', duration: '30 min', type: 'video', preview: false },
      { title: 'Draw Frame & Lap Former', duration: '20 min', type: 'video', preview: false },
      { title: 'Combing Process', duration: '22 min', type: 'video', preview: false },
    ]},
    { title: 'Ring Spinning', lessons: [
      { title: 'Speed Frame Operation', duration: '28 min', type: 'video', preview: false },
      { title: 'Ring Frame Mechanism', duration: '35 min', type: 'video', preview: false },
      { title: 'Yarn Quality Parameters', duration: '20 min', type: 'video', preview: false },
      { title: 'Ring Spinning Assignment', duration: '—', type: 'assignment', preview: false },
    ]},
  ],
  whatYouLearn: ['Understand fiber properties and preparation', 'Operate blow room and carding machines', 'Master ring spinning fundamentals', 'Analyze yarn quality parameters', 'Apply quality control methods', 'Understand modern spinning trends'],
  requirements: ['Basic knowledge of textile fibers', 'Interest in textile manufacturing', 'No prior spinning knowledge required'],
};

const CourseDetail = () => {
  const { slug } = useParams();
  const [expandedSections, setExpandedSections] = useState<number[]>([0]);
  const addItem = useCartStore((s) => s.addItem);

  const toggleSection = (i: number) => {
    setExpandedSections((prev) => prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]);
  };

  const finalPrice = COURSE.discount_price ?? COURSE.price;
  const discount = COURSE.discount_price ? Math.round((1 - COURSE.discount_price / COURSE.price) * 100) : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <SEOHead
        title={COURSE.title}
        description={COURSE.shortDescription}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: COURSE.title,
          description: COURSE.shortDescription,
          provider: { '@type': 'EducationalOrganization', name: 'Online Textile School' },
          instructor: { '@type': 'Person', name: COURSE.instructor },
          aggregateRating: { '@type': 'AggregateRating', ratingValue: COURSE.rating, reviewCount: COURSE.ratingCount, bestRating: 5 },
          offers: { '@type': 'Offer', price: finalPrice, priceCurrency: 'BDT', availability: 'https://schema.org/InStock' },
          courseMode: 'Online',
          inLanguage: COURSE.language,
          hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online' },
        }}
      />
      <UtilityBar />
      <Header />
      <main className="flex-1 pb-14 lg:pb-0">
        {/* Hero */}
        <div className="bg-primary text-primary-foreground py-8 md:py-12">
          <div className="container">
            <div className="flex items-center gap-2 text-sm text-primary-foreground/60 mb-4">
              <Link to="/" className="hover:text-primary-foreground">Home</Link> / <Link to="/courses" className="hover:text-primary-foreground">Courses</Link> / <span>{COURSE.category}</span>
            </div>
            <div className="max-w-3xl">
              <Badge className="mb-3 bg-accent text-accent-foreground">{COURSE.difficulty}</Badge>
              <h1 className="font-heading text-2xl md:text-4xl font-bold mb-4">{COURSE.title}</h1>
              <p className="text-primary-foreground/80 mb-4">{COURSE.shortDescription}</p>
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-warning text-warning" />{COURSE.rating} ({COURSE.ratingCount} reviews)</span>
                <span className="flex items-center gap-1"><Users className="h-4 w-4" />{COURSE.students} students</span>
                <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{COURSE.duration}</span>
              </div>
              <p className="text-sm text-primary-foreground/60 mt-2">By {COURSE.instructor} • Last updated {COURSE.updatedAt}</p>
            </div>
          </div>
        </div>

        <div className="container py-6">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Main Content */}
            <div className="flex-1">
              {/* Intro Video */}
              <div className="aspect-video bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl flex items-center justify-center mb-6 cursor-pointer group border">
                <div className="bg-accent rounded-full p-4 group-hover:scale-110 transition-transform"><Play className="h-8 w-8 text-accent-foreground fill-accent-foreground" /></div>
              </div>

              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="w-full justify-start border-b rounded-none bg-transparent h-auto p-0 gap-0">
                  {['overview', 'curriculum', 'instructor', 'reviews'].map((tab) => (
                    <TabsTrigger key={tab} value={tab} className="capitalize rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3">
                      {tab}
                    </TabsTrigger>
                  ))}
                </TabsList>

                <TabsContent value="overview" className="pt-6 space-y-6">
                  <div>
                    <h2 className="font-heading text-xl font-bold mb-4">What you'll learn</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {COURSE.whatYouLearn.map((item, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm"><span className="text-success mt-0.5">✓</span>{item}</div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h2 className="font-heading text-xl font-bold mb-4">Requirements</h2>
                    <ul className="space-y-1">{COURSE.requirements.map((r, i) => <li key={i} className="text-sm text-muted-foreground flex items-start gap-2"><span>•</span>{r}</li>)}</ul>
                  </div>
                  <div>
                    <h2 className="font-heading text-xl font-bold mb-4">Description</h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">{COURSE.description}</p>
                  </div>
                </TabsContent>

                <TabsContent value="curriculum" className="pt-6">
                  <h2 className="font-heading text-xl font-bold mb-4">Course Curriculum</h2>
                  <p className="text-sm text-muted-foreground mb-4">{COURSE.sections.length} sections • {COURSE.lessons} lessons • {COURSE.duration} total</p>
                  <div className="space-y-2">
                    {COURSE.sections.map((section, i) => (
                      <div key={i} className="border rounded-lg overflow-hidden">
                        <button onClick={() => toggleSection(i)} className="w-full flex items-center justify-between p-4 bg-secondary/50 hover:bg-secondary transition-colors text-left">
                          <div>
                            <span className="font-heading font-semibold text-sm">{section.title}</span>
                            <span className="text-xs text-muted-foreground ml-2">({section.lessons.length} lessons)</span>
                          </div>
                          {expandedSections.includes(i) ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                        {expandedSections.includes(i) && (
                          <div className="divide-y">
                            {section.lessons.map((lesson, j) => (
                              <div key={j} className="flex items-center justify-between p-3 px-4 text-sm hover:bg-muted/30">
                                <div className="flex items-center gap-3">
                                  {lesson.preview ? <Play className="h-4 w-4 text-primary" /> : <Lock className="h-4 w-4 text-muted-foreground" />}
                                  <span className={lesson.preview ? 'text-primary' : ''}>{lesson.title}</span>
                                  {lesson.preview && <Badge variant="outline" className="text-xs">Preview</Badge>}
                                </div>
                                <span className="text-xs text-muted-foreground">{lesson.duration}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="instructor" className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-primary-light flex items-center justify-center text-primary-foreground font-heading font-bold text-xl shrink-0">MR</div>
                    <div>
                      <h3 className="font-heading font-semibold text-lg">{COURSE.instructor}</h3>
                      <p className="text-sm text-muted-foreground mt-1">{COURSE.instructorBio}</p>
                      <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                        <span><Star className="h-3 w-3 inline mr-1" />{COURSE.rating} Rating</span>
                        <span><Users className="h-3 w-3 inline mr-1" />{COURSE.students} Students</span>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="reviews" className="pt-6">
                  <div className="text-center py-8 text-muted-foreground">
                    <Star className="h-12 w-12 mx-auto mb-3 text-muted" />
                    <p>Reviews will appear here once students start rating this course.</p>
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            {/* Sticky Purchase Card */}
            <div className="lg:w-80 shrink-0">
              <div className="sticky top-20 bg-card border rounded-xl p-6 shadow-lg space-y-4">
                <div className="flex items-end gap-2">
                  <span className="font-heading text-3xl font-bold text-foreground">৳{finalPrice.toLocaleString()}</span>
                  {discount > 0 && (
                    <>
                      <span className="text-lg text-muted-foreground line-through">৳{COURSE.price.toLocaleString()}</span>
                      <Badge className="bg-accent text-accent-foreground">{discount}% off</Badge>
                    </>
                  )}
                </div>
                <Button className="w-full h-12 bg-accent hover:bg-accent-hover text-accent-foreground font-semibold" onClick={() => addItem({ id: COURSE.id, type: 'course', title: COURSE.title, price: COURSE.price, discount_price: COURSE.discount_price ?? undefined })}>
                  <ShoppingCart className="h-4 w-4 mr-2" />Add to Cart
                </Button>
                <Button variant="outline" className="w-full h-12">Buy Now</Button>
                <div className="text-xs text-muted-foreground space-y-2 pt-2 border-t">
                  <p className="font-semibold text-foreground text-sm">This course includes:</p>
                  <p className="flex items-center gap-2"><Clock className="h-3 w-3" /> Full lifetime access</p>
                  <p className="flex items-center gap-2"><Award className="h-3 w-3" /> Certificate on completion</p>
                  <p className="flex items-center gap-2"><Smartphone className="h-3 w-3" /> Access on mobile and desktop</p>
                  <p className="flex items-center gap-2"><Download className="h-3 w-3" /> Downloadable resources</p>
                  <p className="flex items-center gap-2"><RotateCcw className="h-3 w-3" /> 30-day money-back guarantee</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
};

export default CourseDetail;
