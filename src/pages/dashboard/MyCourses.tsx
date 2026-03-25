import { useEnrollments } from '@/hooks/useEnrollments';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { BookOpen } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

const MyCourses = () => {
  const { data: enrollments = [], isLoading } = useEnrollments();
  const navigate = useNavigate();

  if (isLoading) {
    return <div className="animate-pulse text-muted-foreground py-12 text-center">Loading courses...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-2xl font-bold">My Courses</h2>
        <Button variant="outline" onClick={() => navigate('/courses')}>Browse More</Button>
      </div>

      {enrollments.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <BookOpen className="h-16 w-16 mx-auto mb-4 text-muted" />
          <h3 className="font-heading font-bold text-lg mb-2">No courses yet</h3>
          <p className="mb-4">Enroll in a course to start learning.</p>
          <Button className="bg-accent hover:bg-accent-hover text-accent-foreground" onClick={() => navigate('/courses')}>
            Explore Courses
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {enrollments.map((enrollment: any) => {
            const course = enrollment.courses;
            return (
              <div key={enrollment.id} className="bg-card border rounded-xl overflow-hidden group hover:shadow-md transition-shadow">
                <div className="aspect-video relative overflow-hidden">
                  <img
                    src={course?.thumbnail_url || '/placeholder.svg'}
                    alt={course?.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  {enrollment.completed_at && (
                    <div className="absolute top-2 right-2 bg-green-600 text-white text-xs px-2 py-1 rounded-full font-medium">
                      Completed ✓
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-heading font-bold text-sm line-clamp-2 mb-2">{course?.title}</h3>
                  <p className="text-xs text-muted-foreground mb-3">
                    {course?.user_profiles?.full_name || 'Instructor'} · {course?.total_lessons || 0} lessons
                  </p>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium">{enrollment.progress_pct || 0}%</span>
                    </div>
                    <Progress value={enrollment.progress_pct || 0} className="h-2" />
                  </div>
                  <Button
                    className="w-full mt-3 bg-primary hover:bg-primary/90"
                    size="sm"
                    onClick={() => navigate(`/courses/${course?.slug}`)}
                  >
                    {enrollment.progress_pct > 0 ? 'Continue Learning' : 'Start Course'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyCourses;
