import { useState, useMemo, useCallback } from 'react';
import { Plus, History, Refrigerator, CheckSquare, Square, Utensils, Package, X } from 'lucide-react';
import { useFoodStore } from '@/store/useFoodStore';
import { getRemainingDays } from '@/utils/dateUtils';
import { getStatus } from '@/utils/statusUtils';
import { FilterType, FoodItem, ArchiveReason } from '@/types';
import FoodCard from '@/components/FoodCard';
import FilterTabs from '@/components/FilterTabs';
import StatsHeader from '@/components/StatsHeader';
import AddFoodModal from '@/components/AddFoodModal';
import ConfirmModal from '@/components/ConfirmModal';

interface DashboardProps {
  onNavigate: (page: string) => void;
}

interface ConfirmConfig {
  isOpen: boolean;
  title: string;
  message: string;
  type: 'danger' | 'warning' | 'info';
  reason: ArchiveReason | null;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const { getActiveFoods, getStats, archiveFoods } = useFoodStore();
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState<ConfirmConfig>({
    isOpen: false,
    title: '',
    message: '',
    type: 'warning',
    reason: null,
  });

  const activeFoods = getActiveFoods();
  const stats = getStats();

  const filteredFoods = useMemo(() => {
    if (activeFilter === 'all') return activeFoods;
    return activeFoods.filter((food) => {
      const remainingDays = getRemainingDays(food.purchaseDate, food.shelfLifeDays);
      return getStatus(remainingDays) === activeFilter;
    });
  }, [activeFoods, activeFilter]);

  const filteredFoodIds = useMemo(() => {
    return filteredFoods.map(f => f.id);
  }, [filteredFoods]);

  const allFilteredSelected = filteredFoodIds.length > 0 && filteredFoodIds.every(id => selectedIds.has(id));
  const someFilteredSelected = filteredFoodIds.some(id => selectedIds.has(id));

  const handleAddClick = () => {
    setEditingFood(null);
    setIsModalOpen(true);
  };

  const handleEditClick = (food: FoodItem) => {
    setEditingFood(food);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingFood(null);
  };

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    setSelectedIds(prev => {
      if (allFilteredSelected) {
        const next = new Set(prev);
        filteredFoodIds.forEach(id => next.delete(id));
        return next;
      } else {
        const next = new Set(prev);
        filteredFoodIds.forEach(id => next.add(id));
        return next;
      }
    });
  }, [allFilteredSelected, filteredFoodIds]);

  const handleBatchEaten = useCallback(() => {
    if (selectedIds.size === 0) return;
    setConfirmConfig({
      isOpen: true,
      title: '确认批量吃完',
      message: `确定将选中的 ${selectedIds.size} 样食材标记为已吃完？`,
      type: 'warning',
      reason: 'eaten',
    });
  }, [selectedIds]);

  const handleBatchDiscarded = useCallback(() => {
    if (selectedIds.size === 0) return;
    setConfirmConfig({
      isOpen: true,
      title: '确认批量丢弃',
      message: `确定将选中的 ${selectedIds.size} 样食材标记为已丢弃？`,
      type: 'danger',
      reason: 'discarded',
    });
  }, [selectedIds]);

  const handleConfirmAction = useCallback(() => {
    if (!confirmConfig.reason) return;
    archiveFoods(Array.from(selectedIds), confirmConfig.reason);
    setSelectedIds(new Set());
    setIsBatchMode(false);
    setConfirmConfig(prev => ({ ...prev, isOpen: false, reason: null }));
  }, [confirmConfig.reason, selectedIds, archiveFoods]);

  const handleCancelAction = useCallback(() => {
    setConfirmConfig(prev => ({ ...prev, isOpen: false, reason: null }));
  }, []);

  const exitBatchMode = useCallback(() => {
    setIsBatchMode(false);
    setSelectedIds(new Set());
  }, []);

  const urgentCount = stats.danger + stats.expired;

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-green-50 to-emerald-50">
      <header className="bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500 text-white">
        <div className="max-w-5xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                <Refrigerator size={28} />
              </div>
              <div>
                <h1 className="text-2xl font-bold">冰箱食材管理</h1>
                <p className="text-sm text-white/80">让每一餐都新鲜不浪费</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!isBatchMode && activeFoods.length > 0 && (
                <button
                  onClick={() => setIsBatchMode(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl transition-colors"
                  data-testid="batch-mode-btn"
                >
                  <CheckSquare size={18} />
                  <span className="hidden sm:inline">批量管理</span>
                </button>
              )}
              <button
                onClick={() => onNavigate('history')}
                className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl transition-colors"
              >
                <History size={18} />
                <span className="hidden sm:inline">历史记录</span>
              </button>
            </div>
          </div>

          {urgentCount > 0 && (
            <div className="bg-red-500/90 backdrop-blur rounded-xl px-4 py-3 mb-4 animate-pulse-slow">
              <p className="text-sm font-medium">
                ⚠️ 有 <span className="font-bold text-lg">{urgentCount}</span> 样食材需要紧急处理！
              </p>
            </div>
          )}

          <button
            onClick={handleAddClick}
            className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-white text-green-600 font-bold rounded-2xl shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all active:scale-[0.98]"
          >
            <Plus size={24} />
            添加食材
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        <StatsHeader stats={stats} />

        {isBatchMode && filteredFoods.length > 0 && (
          <div className="bg-white rounded-2xl shadow-md p-4 mb-6 flex items-center justify-between flex-wrap gap-3" data-testid="batch-toolbar">
            <div className="flex items-center gap-3">
              <button
                onClick={toggleSelectAll}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
                data-testid="select-all-btn"
              >
                {allFilteredSelected ? (
                  <CheckSquare size={20} className="text-green-600" />
                ) : someFilteredSelected ? (
                  <CheckSquare size={20} className="text-green-400" />
                ) : (
                  <Square size={20} className="text-gray-400" />
                )}
                <span className="text-sm font-medium text-gray-700">
                  {allFilteredSelected ? '取消全选' : '全选当前'}
                </span>
              </button>
              <span className="text-sm text-gray-500" data-testid="selected-count">
                已选 <span className="font-bold text-green-600">{selectedIds.size}</span> / {filteredFoods.length} 项
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleBatchEaten}
                disabled={selectedIds.size === 0}
                className="flex items-center gap-1 px-4 py-2 bg-green-500 hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-medium rounded-xl transition-colors"
                data-testid="batch-eaten-btn"
              >
                <Utensils size={16} />
                批量吃完
              </button>
              <button
                onClick={handleBatchDiscarded}
                disabled={selectedIds.size === 0}
                className="flex items-center gap-1 px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-medium rounded-xl transition-colors"
                data-testid="batch-discarded-btn"
              >
                <Package size={16} />
                批量丢弃
              </button>
              <button
                onClick={exitBatchMode}
                className="flex items-center gap-1 px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm font-medium rounded-xl transition-colors"
                data-testid="exit-batch-btn"
              >
                <X size={16} />
                取消
              </button>
            </div>
          </div>
        )}

        <div className="mb-6">
          <FilterTabs
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            counts={stats}
          />
        </div>

        {filteredFoods.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🧊</div>
            <h3 className="text-xl font-bold text-gray-600 mb-2">
              {activeFilter === 'all' ? '冰箱里空空如也' : '没有符合条件的食材'}
            </h3>
            <p className="text-gray-400 mb-6">
              {activeFilter === 'all'
                ? '点击上方按钮添加你的第一样食材吧'
                : '试试切换其他筛选条件'}
            </p>
            {activeFilter === 'all' && (
              <button
                onClick={handleAddClick}
                className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-medium rounded-xl transition-colors"
              >
                立即添加
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredFoods.map((food, index) => (
              <FoodCard
                key={food.id}
                food={food}
                onEdit={handleEditClick}
                index={index}
                isBatchMode={isBatchMode}
                isSelected={selectedIds.has(food.id)}
                onToggleSelect={toggleSelect}
              />
            ))}
          </div>
        )}
      </main>

      <AddFoodModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        editFood={editingFood}
      />

      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        type={confirmConfig.type}
        confirmText="确定"
        cancelText="取消"
        onConfirm={handleConfirmAction}
        onCancel={handleCancelAction}
      />
    </div>
  );
}
