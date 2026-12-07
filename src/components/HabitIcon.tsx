import React from 'react';
import {
  BookOpen,
  Brain,
  Code2,
  Coffee,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Heart,
  Leaf,
  Moon,
  Music,
  Sparkles,
  Sun,
  Target,
  Zap,
} from 'lucide-react';
import type { HabitIconId } from '../types/habit';

interface HabitIconProps {
  icon: HabitIconId;
  className?: string;
  strokeWidth?: number;
}

export const HabitIcon: React.FC<HabitIconProps> = ({
  icon,
  className = 'w-5 h-5',
  strokeWidth,
}) => {
  const iconProps = {
    className,
    strokeWidth,
    'aria-hidden': true as const,
  };

  switch (icon) {
    case 'flame':
      return <Flame {...iconProps} />;
    case 'droplets':
      return <Droplets {...iconProps} />;
    case 'book':
      return <BookOpen {...iconProps} />;
    case 'dumbbell':
      return <Dumbbell {...iconProps} />;
    case 'moon':
      return <Moon {...iconProps} />;
    case 'sun':
      return <Sun {...iconProps} />;
    case 'heart':
      return <Heart {...iconProps} />;
    case 'code':
      return <Code2 {...iconProps} />;
    case 'music':
      return <Music {...iconProps} />;
    case 'leaf':
      return <Leaf {...iconProps} />;
    case 'coffee':
      return <Coffee {...iconProps} />;
    case 'sparkles':
      return <Sparkles {...iconProps} />;
    case 'target':
      return <Target {...iconProps} />;
    case 'zap':
      return <Zap {...iconProps} />;
    case 'brain':
      return <Brain {...iconProps} />;
    case 'footprints':
      return <Footprints {...iconProps} />;
    default:
      return <Target {...iconProps} />;
  }
};
