"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import type { NavSection } from "@/lib/content"

/** The left docs sidebar on wide screens (as on ui.opngw.com): the sections of one area. */
export function DocsSidebar({
  sections,
  label,
}: {
  sections: NavSection[]
  label: string
}) {
  const pathname = usePathname()
  return (
    <Sidebar
      collapsible="none"
      aria-label={label}
      className="sticky top-14 hidden h-[calc(100svh-3.5rem)] shrink-0 self-start border-r bg-transparent lg:flex"
    >
      <SidebarContent className="no-scrollbar px-2 py-6">
        {sections.map((section, i) => (
          <SidebarGroup key={`${section.title}-${i}`}>
            <SidebarGroupLabel>{section.title}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.links.map((link) => (
                  <SidebarMenuItem key={link.route}>
                    <SidebarMenuButton
                      isActive={pathname === link.route}
                      render={
                        <Link
                          href={link.route}
                          aria-current={
                            pathname === link.route ? "page" : undefined
                          }
                        />
                      }
                    >
                      {link.name}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  )
}
