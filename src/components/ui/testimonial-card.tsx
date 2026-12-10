import { cn } from "@/lib/utils"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"

export interface TestimonialAuthor {
  name: string
  handle: string
  avatar: string
}

export interface TestimonialCardProps {
  author: TestimonialAuthor
  text: string
  href?: string
  className?: string
}

export function TestimonialCard({ 
  author,
  text,
  href,
  className
}: TestimonialCardProps) {
  const Card = href ? 'a' : 'div'
  
  return (
    <Card
      {...(href ? { href } : {})}
      className={cn(
        // Layout & sizing
        "flex flex-col rounded-xl p-6 sm:p-8",
        "w-full h-full relative overflow-hidden group",
        
        // Theme Styles (Glassmorphism + Circuit Theme)
        "glass-card", // Uses usage of glass-card defined in globals.css
        "bg-slate-900/40 hover:bg-slate-900/60 transition-colors duration-300",
        "border border-slate-700/50 hover:border-emerald-500/30",
        
        className
      )}
    >
      <div className="absolute -top-2 -right-2 text-emerald-500/5 group-hover:text-emerald-500/10 transition-colors z-0 pointer-events-none scale-150">
        <svg width="120" height="120" viewBox="0 0 24 24" fill="currentColor">
           <path d="M14.017 21L14.017 18C14.017 16.896 14.913 16 16.017 16H19.017C19.569 16 20.017 15.552 20.017 15V9C20.017 8.448 19.569 8 19.017 8H15.017C14.465 8 14.017 7.552 14.017 7V3H19.017C20.674 3 22.017 4.343 22.017 6V15C22.017 18.314 19.331 21 16.017 21H14.017ZM5.01697 21L5.01697 18C5.01697 16.896 5.91297 16 7.01697 16H10.017C10.569 16 11.017 15.552 11.017 15V9C11.017 8.448 10.569 8 10.017 8H6.01697C5.46497 8 5.01697 7.552 5.01697 7V3H10.017C11.674 3 13.017 4.343 13.017 6V15C13.017 18.314 10.331 21 7.01697 21H5.01697Z" />
        </svg>
      </div>
      <div className="flex items-center gap-4 mb-4 relative z-10">
        <Avatar className="h-12 w-12 border border-slate-700">
          <AvatarImage src={author.avatar} alt={author.name} />
          <AvatarFallback className="bg-slate-800 text-slate-400">{author.name.substring(0,2)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col items-start">
          <h3 className="text-md font-semibold leading-none text-slate-100">
            {author.name}
          </h3>
          <p className="text-sm text-emerald-400 group-hover:text-emerald-300 transition-colors">
            {author.handle}
          </p>
        </div>
      </div>
      <p className="text-sm sm:text-base text-slate-300 leading-relaxed italic relative">
         &quot;{text}&quot;
      </p>
    </Card>
  )
}
