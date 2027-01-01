import { useState } from 'react';
import type { TabId } from './types';
import { NikahPlanProvider } from './store/NikahPlanContext';
import { AppShell } from './components/layout/AppShell';
import { OverviewTab } from './components/overview/OverviewTab';
import { MonthlyBudgetTab } from './components/budget/MonthlyBudgetTab';
import { SavingsRunwayTab } from './components/savings/SavingsRunwayTab';
import { WeddingExpensesTab } from './components/expenses/WeddingExpensesTab';
import { SettingsTab } from './components/settings/SettingsTab';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [checkInSignal, setCheckInSignal] = useState(0);

  const handleQuickLogCheckIn = () => {
    setActiveTab('savings');
    setCheckInSignal((n) => n + 1);
  };

  return (
    <NikahPlanProvider>
      <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
        {activeTab === 'overview' && (
          <OverviewTab
            onNavigate={setActiveTab}
            onQuickLogCheckIn={handleQuickLogCheckIn}
          />
        )}
        {activeTab === 'budget' && <MonthlyBudgetTab />}
        {activeTab === 'savings' && <SavingsRunwayTab openCheckInSignal={checkInSignal} />}
        {activeTab === 'expenses' && <WeddingExpensesTab />}
        {activeTab === 'settings' && <SettingsTab />}
      </AppShell>
    </NikahPlanProvider>
  );
}
export default App;
