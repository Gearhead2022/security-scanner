export const navigationItems = [
    {
        label: "Dashboard",
        href: "/",
    },
    {
        label: "Projects",
        href: "/projects",
    },
    {
        label: "Scan Targets",
        href: "/scan-targets",
    },
    {
        label: "Scan History",
        href: "/scans",
    },
] as const;

export function isNavigationActive(
    pathname: string,
    href: string
): boolean {

    if (href === "/") {
        return pathname === "/";
    }

    return (
        pathname === href ||
        pathname.startsWith(`${href}/`)
    );
}

export function getNavigationTitle(
    pathname: string
): string {

    const item = navigationItems.find((item) =>
        isNavigationActive(pathname, item.href)
    );

    return item?.label ?? "Security Scanner";
}