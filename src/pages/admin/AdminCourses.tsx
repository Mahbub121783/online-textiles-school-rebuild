import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { LayoutDashboard, BookOpen, Video, GraduationCap, HelpCircle, ClipboardList, Award, Settings } from 'lucide-react';
import CourseDashboardTab from './course-management/CourseDashboardTab';
import CoursesListTab from './course-management/CoursesListTab';
import LessonMakerTab from './course-management/LessonMakerTab';
import GradebookTab from './course-management/GradebookTab';
import QuizManagementTab from './course-management/QuizManagementTab';
import AssignmentTab from './course-management/AssignmentTab';
import AdminCertificates from './AdminCertificates';
import CourseSettingsTab from './course-management/CourseSettingsTab';

const subTabs = [
  { value: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { value: 'courses', label: 'Courses', icon: BookOpen },
  { value: 'lessons', label: 'Lessons', icon: Video },
  { value: 'gradebook', label: 'Gradebook', icon: GraduationCap },
  { value: 'quizzes', label: 'Quizzes', icon: HelpCircle },
  { value: 'assignments', label: 'Assignments', icon: ClipboardList },
  { value: 'certificates', label: 'Certificates', icon: Award },
  { value: 'settings', label: 'Settings', icon: Settings },
];

const AdminCourses = () => {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="space-y-4">
      <h2 className="font-heading text-2xl font-bold">Course Management</h2>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
          <TabsList className="inline-flex h-auto p-1 gap-0.5 bg-muted/50 w-auto min-w-max">
            {subTabs.map(t => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="gap-1.5 text-xs sm:text-sm px-2.5 py-1.5 data-[state=active]:bg-background data-[state=active]:shadow-sm whitespace-nowrap"
              >
                <t.icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.label}</span>
                <span className="sm:hidden">{t.label.slice(0, 4)}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="dashboard" className="mt-4"><CourseDashboardTab /></TabsContent>
        <TabsContent value="courses" className="mt-4"><CoursesListTab /></TabsContent>
        <TabsContent value="lessons" className="mt-4"><LessonMakerTab /></TabsContent>
        <TabsContent value="gradebook" className="mt-4"><GradebookTab /></TabsContent>
        <TabsContent value="quizzes" className="mt-4"><QuizManagementTab /></TabsContent>
        <TabsContent value="assignments" className="mt-4"><AssignmentTab /></TabsContent>
        <TabsContent value="certificates" className="mt-4"><AdminCertificates /></TabsContent>
        <TabsContent value="settings" className="mt-4"><CourseSettingsTab /></TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminCourses;
