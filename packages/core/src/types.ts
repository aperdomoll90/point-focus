export type IInteractionType = 'click' | 'hover' | 'keyboard' | 'external'
export type IMoveType = 'follow' | 'drag'
export type IZoomType = 'click' | 'hover'

export interface ICoordinateProps {
  x: number
  y: number
}

export interface IPositionProps {
  left: number
  top: number
}

export interface IDimensionsProps {
  width: number
  height: number
}

export interface IBoundsProps extends IDimensionsProps {
  left: number
  top: number
}

export interface IClampBoundsProps {
  minLeft: number
  maxLeft: number
  minTop: number
  maxTop: number
}

export interface IVelocityProps {
  vx: number
  vy: number
}

export interface IPointerSampleProps extends ICoordinateProps {
  time: number
}

export interface IDragResultProps {
  velocity: IVelocityProps
  final: ICoordinateProps
  moved: boolean
}

export interface IPagePointProps {
  pageX?: number
  pageY?: number
  touches?: ArrayLike<{ pageX: number; pageY: number }>
}
