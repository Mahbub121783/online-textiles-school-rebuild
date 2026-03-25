import { useParams } from 'react-router-dom';
import SmtpSettingsTab from './setup/SmtpSettingsTab';
import EmailTemplatesTab from './setup/EmailTemplatesTab';

const tabComponents: Record<string, React.ComponentType> = {
  smtp: SmtpSettingsTab,
  'email-templates': EmailTemplatesTab,
};

const tabTitles: Record<string, string> = {
  smtp: 'SMTP Configuration',
  'email-templates': 'Email Templates',
};

const AdminSetup = () => {
  const { tab } = useParams<{ tab?: string }>();
  const activeTab = tab && tab in tabComponents ? tab : 'smtp';
  const Component = tabComponents[activeTab];

  return (
    <div className="space-y-4">
      <h2 className="font-heading text-2xl font-bold">{tabTitles[activeTab]}</h2>
      <Component />
    </div>
  );
};

export default AdminSetup;
