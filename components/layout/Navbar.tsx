'use client';

import { useTheme } from 'next-themes';
import { Sun, Moon, GitBranch, Code2, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export function Navbar() {
  const { theme, setTheme } = useTheme();

  return (
    <motion.header
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-xl"
    >
      <div className="flex h-14 items-center px-4 gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group mr-4">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
            <Zap className="w-4 h-4 text-primary" />
            <div className="absolute inset-0 rounded-lg bg-primary/20 blur-sm group-hover:blur-md transition-all opacity-0 group-hover:opacity-100" />
          </div>
          <span className="font-bold text-lg tracking-tight gradient-text">JSFlow</span>
        </Link>

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-1 text-sm text-muted-foreground">
          <NavLink href="#" icon={<Code2 className="w-3.5 h-3.5" />} label="Compiler" active />
        </nav>

        <div className="flex-1" />

        {/* Tag */}
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs text-primary font-medium">Understand Every Line</span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle theme"
          >
            <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg hover:bg-muted hover:text-foreground transition-colors"
          >
            <GitBranch className="h-4 w-4" />
          </a>
        </div>
      </div>
    </motion.header>
  );
}

function NavLink({ href, icon, label, active }: { href: string; icon: React.ReactNode; label: string; active?: boolean }) {
  return (
    <a
      href={href}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors hover:text-foreground hover:bg-accent ${
        active ? 'text-foreground bg-accent' : ''
      }`}
    >
      {icon}
      {label}
    </a>
  );
}
