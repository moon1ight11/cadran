import type { ReactNode, SVGProps } from "react";

export type IconName =
    | "close"
    | "edit"
    | "trash"
    | "print"
    | "watch"
    | "search"
    | "bookmark"
    | "image";

const ICON_PATHS: Record<IconName, ReactNode> = {
    close: <path d="M6 6l12 12M18 6L6 18" />,
    edit: (
        <>
            <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
            <path d="m14 6 4 4" />
        </>
    ),
    trash: (
        <>
            <path d="M4 7h16" />
            <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            <path d="m6 7 1 13h10l1-13" />
            <path d="M10 11v5M14 11v5" />
        </>
    ),
    print: (
        <>
            <path d="M7 9V4h10v5" />
            <path d="M7 18H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2" />
            <path d="M7 14h10v7H7z" />
        </>
    ),
    watch: (
        <>
            <circle cx="12" cy="12" r="8" />
            <path d="M12 8v4l3 2" />
        </>
    ),
    search: (
        <>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4.2-4.2" />
        </>
    ),
    bookmark: <path d="M6 3h12v18l-6-4.2L6 21Z" />,
    image: (
        <>
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <circle cx="8.5" cy="9.5" r="1.5" />
            <path d="m4 17 5-5 4 4 3-3 4 4" />
        </>
    ),
};

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
    name: IconName;
    size?: number;
}

export default function Icon({ name, size = 16, ...rest }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            width={size}
            height={size}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
            {...rest}
        >
            {ICON_PATHS[name]}
        </svg>
    );
}
