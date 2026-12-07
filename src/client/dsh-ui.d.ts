declare module '@deepseek-ai/dsh-client-ui-primitives' {
  import type { ComponentType, ReactNode } from 'react'

  interface IconProps {
    size: number
    'aria-hidden'?: boolean
  }

  export const FishLogo: ComponentType<IconProps>
  export const IconChevronLeftOutlineRegular: ComponentType<IconProps>
  export const IconChevronRightOutlineRegular: ComponentType<IconProps>
  export const IconDownloadOutlineRegular: ComponentType<IconProps>
  export const IconFolderOpenRegular: ComponentType<IconProps>
  export const IconNewChatOutlineRegular: ComponentType<IconProps>
  export const IconSearchOutlineRegular: ComponentType<IconProps>
  export const Tooltip: ComponentType<{
    label: string
    side: 'right'
    portal: boolean
    children?: ReactNode
  }>
}
