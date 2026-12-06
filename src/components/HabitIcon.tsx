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
}

export const HabitIcon: React.FC<HabitIconProps> = ({ icon, className = 'w-5 h-5' }) => {
  switch (icon) {
    case 'flame':
      return <Flame className={className} />;
    case 'droplets':
      return <Droplets className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'dumbbell':
      return <Dumbbell className={className} />;
    case 'moon':
      return <Moon className={className} />;
    case 'sun':
      return <Sun className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'leaf':
      return <Leaf className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'target':
      return <Target className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'brain':
      return <Brain className={className} />;
    case 'footprints':
      return <Footprints className={className} />;
    default:
      return <Target className={className} />;
  }
};
