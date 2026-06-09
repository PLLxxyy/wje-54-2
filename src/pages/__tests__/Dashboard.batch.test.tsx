import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Dashboard from '../Dashboard';
import { useFoodStore } from '@/store/useFoodStore';

function createTestFoodData(name: string, purchaseDate: string, shelfLifeDays: number) {
  return {
    name,
    purchaseDate,
    shelfLifeDays,
    location: 'fridge' as const,
    quantity: 1,
    unit: '个',
    emoji: '🥬',
  };
}

describe('看板批量操作组件交互', () => {
  beforeEach(() => {
    localStorage.clear();
    useFoodStore.setState({ foods: [] });
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-09'));
  });

  afterEach(() => {
    localStorage.clear();
    vi.useRealTimers();
  });

  it('应显示批量管理按钮（有食材时）', () => {
    const { addFood } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));

    render(<Dashboard onNavigate={() => {}} />);

    expect(screen.getByTestId('batch-mode-btn')).toBeInTheDocument();
    expect(screen.getByText('批量管理')).toBeInTheDocument();
  });

  it('不应显示批量管理按钮（无食材时）', () => {
    render(<Dashboard onNavigate={() => {}} />);

    expect(screen.queryByTestId('batch-mode-btn')).not.toBeInTheDocument();
  });

  it('点击批量管理按钮应进入批量模式', () => {
    const { addFood } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));
    addFood(createTestFoodData('面包', '2026-06-06', 5));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    expect(screen.getByTestId('batch-toolbar')).toBeInTheDocument();
    expect(screen.getByTestId('select-all-btn')).toBeInTheDocument();
    expect(screen.getByTestId('batch-eaten-btn')).toBeInTheDocument();
    expect(screen.getByTestId('batch-discarded-btn')).toBeInTheDocument();
    expect(screen.getByTestId('exit-batch-btn')).toBeInTheDocument();
  });

  it('批量模式下应显示每个食材的复选框', () => {
    const { addFood } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));
    addFood(createTestFoodData('面包', '2026-06-06', 5));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    const foods = useFoodStore.getState().foods;
    expect(foods).toHaveLength(2);

    foods.forEach((food) => {
      const card = screen.getByTestId(`food-card-${food.id}`);
      expect(card).toBeInTheDocument();
    });
  });

  it('点击食材卡片应切换选中状态', () => {
    const { addFood } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));
    addFood(createTestFoodData('面包', '2026-06-06', 5));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    const foods = useFoodStore.getState().foods;
    const firstCard = screen.getByTestId(`food-card-${foods[0].id}`);

    expect(screen.getByTestId('selected-count')).toHaveTextContent('已选 0 / 2 项');

    fireEvent.click(firstCard);
    expect(screen.getByTestId('selected-count')).toHaveTextContent('已选 1 / 2 项');

    fireEvent.click(firstCard);
    expect(screen.getByTestId('selected-count')).toHaveTextContent('已选 0 / 2 项');
  });

  it('点击全选按钮应选中当前筛选的所有食材', () => {
    const { addFood } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));
    addFood(createTestFoodData('面包', '2026-06-06', 5));
    addFood(createTestFoodData('鸡蛋', '2026-06-01', 30));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    expect(screen.getByTestId('selected-count')).toHaveTextContent('已选 0 / 3 项');
    expect(screen.getByTestId('select-all-btn')).toHaveTextContent('全选当前');

    fireEvent.click(screen.getByTestId('select-all-btn'));
    expect(screen.getByTestId('selected-count')).toHaveTextContent('已选 3 / 3 项');
    expect(screen.getByTestId('select-all-btn')).toHaveTextContent('取消全选');

    fireEvent.click(screen.getByTestId('select-all-btn'));
    expect(screen.getByTestId('selected-count')).toHaveTextContent('已选 0 / 3 项');
    expect(screen.getByTestId('select-all-btn')).toHaveTextContent('全选当前');
  });

  it('未选中任何食材时，批量操作按钮应禁用', () => {
    const { addFood } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    expect(screen.getByTestId('batch-eaten-btn')).toBeDisabled();
    expect(screen.getByTestId('batch-discarded-btn')).toBeDisabled();
  });

  it('选中食材后，批量操作按钮应启用', () => {
    const { addFood } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    const foods = useFoodStore.getState().foods;
    const firstCard = screen.getByTestId(`food-card-${foods[0].id}`);
    fireEvent.click(firstCard);

    expect(screen.getByTestId('batch-eaten-btn')).not.toBeDisabled();
    expect(screen.getByTestId('batch-discarded-btn')).not.toBeDisabled();
  });

  it('点击批量吃完按钮应显示确认弹窗', () => {
    const { addFood } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));
    addFood(createTestFoodData('面包', '2026-06-06', 5));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    const foods = useFoodStore.getState().foods;
    fireEvent.click(screen.getByTestId(`food-card-${foods[0].id}`));
    fireEvent.click(screen.getByTestId(`food-card-${foods[1].id}`));

    fireEvent.click(screen.getByTestId('batch-eaten-btn'));

    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();
    expect(screen.getByText('确认批量吃完')).toBeInTheDocument();
    expect(screen.getByText('确定将选中的 2 样食材标记为已吃完？')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-modal-confirm')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-modal-cancel')).toBeInTheDocument();
  });

  it('点击批量丢弃按钮应显示确认弹窗', () => {
    const { addFood } = useFoodStore.getState();
    addFood(createTestFoodData('过期牛奶', '2026-05-28', 7));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    const foods = useFoodStore.getState().foods;
    fireEvent.click(screen.getByTestId(`food-card-${foods[0].id}`));

    fireEvent.click(screen.getByTestId('batch-discarded-btn'));

    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();
    expect(screen.getByText('确认批量丢弃')).toBeInTheDocument();
    expect(screen.getByText('确定将选中的 1 样食材标记为已丢弃？')).toBeInTheDocument();
  });

  it('确认弹窗点击取消应关闭弹窗且不执行操作', () => {
    const { addFood, getActiveFoods } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    const foods = useFoodStore.getState().foods;
    fireEvent.click(screen.getByTestId(`food-card-${foods[0].id}`));

    fireEvent.click(screen.getByTestId('batch-eaten-btn'));
    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('confirm-modal-cancel'));
    expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();

    expect(getActiveFoods()).toHaveLength(1);
    expect(screen.getByTestId('batch-toolbar')).toBeInTheDocument();
  });

  it('确认弹窗点击遮罩层应关闭弹窗且不执行操作', () => {
    const { addFood, getActiveFoods } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    const foods = useFoodStore.getState().foods;
    fireEvent.click(screen.getByTestId(`food-card-${foods[0].id}`));

    fireEvent.click(screen.getByTestId('batch-eaten-btn'));
    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('confirm-modal-overlay'));
    expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();

    expect(getActiveFoods()).toHaveLength(1);
  });

  it('确认弹窗点击X按钮应关闭弹窗且不执行操作', () => {
    const { addFood, getActiveFoods } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    const foods = useFoodStore.getState().foods;
    fireEvent.click(screen.getByTestId(`food-card-${foods[0].id}`));

    fireEvent.click(screen.getByTestId('batch-eaten-btn'));
    expect(screen.getByTestId('confirm-modal')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('confirm-modal-close'));
    expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();

    expect(getActiveFoods()).toHaveLength(1);
  });

  it('批量吃完确认后应正确归档食材', () => {
    const { addFood, getActiveFoods, getArchivedFoods } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));
    addFood(createTestFoodData('面包', '2026-06-06', 5));
    addFood(createTestFoodData('鸡蛋', '2026-06-01', 30));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    const foods = useFoodStore.getState().foods;
    fireEvent.click(screen.getByTestId(`food-card-${foods[0].id}`));
    fireEvent.click(screen.getByTestId(`food-card-${foods[1].id}`));

    fireEvent.click(screen.getByTestId('batch-eaten-btn'));
    fireEvent.click(screen.getByTestId('confirm-modal-confirm'));

    expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
    expect(screen.queryByTestId('batch-toolbar')).not.toBeInTheDocument();

    const activeFoods = getActiveFoods();
    expect(activeFoods).toHaveLength(1);
    expect(activeFoods[0].name).toBe('鸡蛋');

    const archivedFoods = getArchivedFoods();
    expect(archivedFoods).toHaveLength(2);
    expect(archivedFoods.every(f => f.archiveReason === 'eaten')).toBe(true);
  });

  it('批量丢弃确认后应正确归档食材', () => {
    const { addFood, getActiveFoods, getArchivedFoods } = useFoodStore.getState();
    addFood(createTestFoodData('过期A', '2026-05-20', 7));
    addFood(createTestFoodData('过期B', '2026-05-15', 7));
    addFood(createTestFoodData('新鲜', '2026-06-05', 14));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    const foods = useFoodStore.getState().foods;
    fireEvent.click(screen.getByTestId(`food-card-${foods[0].id}`));
    fireEvent.click(screen.getByTestId(`food-card-${foods[1].id}`));

    fireEvent.click(screen.getByTestId('batch-discarded-btn'));
    fireEvent.click(screen.getByTestId('confirm-modal-confirm'));

    const activeFoods = getActiveFoods();
    expect(activeFoods).toHaveLength(1);
    expect(activeFoods[0].name).toBe('新鲜');

    const archivedFoods = getArchivedFoods();
    expect(archivedFoods).toHaveLength(2);
    expect(archivedFoods.every(f => f.archiveReason === 'discarded')).toBe(true);
  });

  it('点击取消按钮应退出批量模式', () => {
    const { addFood } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));
    expect(screen.getByTestId('batch-toolbar')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('exit-batch-btn'));
    expect(screen.queryByTestId('batch-toolbar')).not.toBeInTheDocument();
    expect(screen.getByTestId('batch-mode-btn')).toBeInTheDocument();
  });

  it('全选后批量操作应正确处理所有食材', () => {
    const { addFood, getActiveFoods, getArchivedFoods } = useFoodStore.getState();
    addFood(createTestFoodData('食材1', '2026-06-05', 7));
    addFood(createTestFoodData('食材2', '2026-06-06', 5));
    addFood(createTestFoodData('食材3', '2026-06-01', 30));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));
    fireEvent.click(screen.getByTestId('select-all-btn'));

    expect(screen.getByTestId('selected-count')).toHaveTextContent('已选 3 / 3 项');

    fireEvent.click(screen.getByTestId('batch-eaten-btn'));
    fireEvent.click(screen.getByTestId('confirm-modal-confirm'));

    expect(getActiveFoods()).toHaveLength(0);
    expect(getArchivedFoods()).toHaveLength(3);
  });

  it('批量操作后应清空选中状态', () => {
    const { addFood } = useFoodStore.getState();
    addFood(createTestFoodData('牛奶', '2026-06-05', 7));
    addFood(createTestFoodData('面包', '2026-06-06', 5));

    render(<Dashboard onNavigate={() => {}} />);

    fireEvent.click(screen.getByTestId('batch-mode-btn'));

    const foods = useFoodStore.getState().foods;
    fireEvent.click(screen.getByTestId(`food-card-${foods[0].id}`));

    fireEvent.click(screen.getByTestId('batch-eaten-btn'));
    fireEvent.click(screen.getByTestId('confirm-modal-confirm'));

    fireEvent.click(screen.getByTestId('batch-mode-btn'));
    expect(screen.getByTestId('selected-count')).toHaveTextContent('已选 0 / 1 项');
  });
});
