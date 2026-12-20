import {z} from 'zod';

export const SCENE_TYPES = ['3d_tactical_map', '2_5d_cinematic'] as const;
export const CAMERA_TYPES = ['aerial_reveal', 'push_in', 'static', 'pan', 'orbit'] as const;

export const tacticalSchema = z.object({
  factionAUnits: z.number().int().min(0).max(300),
  factionBUnits: z.number().int().min(0).max(300),
  clashFrame: z.number().int().min(0).optional(),
});

export const cinematicSchema = z.object({
  background: z.string().min(1),
  foreground: z.string().min(1),
});

export const sceneSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    type: z.enum(SCENE_TYPES),
    durationFrames: z.number().int().positive(),
    camera: z.enum(CAMERA_TYPES),
    tactical: tacticalSchema.optional(),
    cinematic: cinematicSchema.optional(),
  })
  .superRefine((scene, ctx) => {
    if (scene.type === '3d_tactical_map' && !scene.tactical) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['tactical'],
        message: '3d_tactical_map scene requires "tactical" data',
      });
    }
    if (scene.type === '3d_tactical_map' && scene.tactical?.clashFrame !== undefined) {
      if (scene.tactical.clashFrame < 0 || scene.tactical.clashFrame > scene.durationFrames) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['tactical', 'clashFrame'],
          message: `clashFrame ${scene.tactical.clashFrame} must be within scene duration ${scene.durationFrames}`,
        });
      }
    }
    if (scene.type === '2_5d_cinematic' && !scene.cinematic) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cinematic'],
        message: '2_5d_cinematic scene requires "cinematic" data (background + foreground)',
      });
    }
  });

export const videoPlanSchema = z
  .object({
    title: z.string().min(1),
    totalFrames: z.number().int().positive().max(2400),
    scenes: z.array(sceneSchema).min(1),
  })
  .superRefine((plan, ctx) => {
    const ids = plan.scenes.map((s) => s.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({code: z.ZodIssueCode.custom, path: ['scenes'], message: 'scene ids must be unique'});
    }
    const sum = plan.scenes.reduce((a, s) => a + s.durationFrames, 0);
    if (sum !== plan.totalFrames) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scenes'],
        message: `sum of scene durations (${sum}) must equal totalFrames (${plan.totalFrames})`,
      });
    }
  });

export type Scene = z.infer<typeof sceneSchema>;
export type VideoPlan = z.infer<typeof videoPlanSchema>;
export type TacticalData = z.infer<typeof tacticalSchema>;
export type CinematicData = z.infer<typeof cinematicSchema>;
