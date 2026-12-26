import * as T from 'three'

/**
 * The CPU WebGL fallback is fill-rate limited. Cache the lit relief and the
 * static models while the camera rests. Restoring depth keeps boats and
 * armies correctly occluded by trees, hills, and town walls.
 */
export function scenicCache(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  live: T.Group,
  background: T.Group,
) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  if (
    !debug ||
    !/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) ||
    !gl.getExtension('EXT_color_buffer_float')
  )
    return
  const samples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array
  const layer = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1),
    samples: samples.includes(4) ? 4 : 0,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const image = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { surface: { value: layer.texture }, depthMap: { value: layer.depthTexture } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `
      uniform sampler2D surface;
      uniform sampler2D depthMap;
      void main(){
        ivec2 pixel=ivec2(gl_FragCoord.xy);
        gl_FragDepth=texelFetch(depthMap,pixel,0).x;
        gl_FragColor=texelFetch(surface,pixel,0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  image.frustumCulled = false
  image.renderOrder = -1
  scene.add(image)
  const dim = new T.Vector2()
  const renderedView = new T.Matrix4(),
    renderedProjection = new T.Matrix4()
  let dirty = true
  return {
    invalidate() {
      dirty = true
    },
    render(moving: boolean, opaqueChanged: boolean) {
      if (moving) {
        image.visible = false
        background.visible = true
        renderer.render(scene, camera)
        dirty = true
        return
      }
      renderer.getDrawingBufferSize(dim)
      if (
        dirty ||
        opaqueChanged ||
        dim.x !== layer.width ||
        dim.y !== layer.height ||
        !renderedView.equals(camera.matrixWorldInverse) ||
        !renderedProjection.equals(camera.projectionMatrix)
      ) {
        renderedView.copy(camera.matrixWorldInverse)
        renderedProjection.copy(camera.projectionMatrix)
        layer.setSize(dim.x, dim.y)
        image.visible = false
        background.visible = true
        live.visible = false
        renderer.setRenderTarget(layer)
        renderer.render(scene, camera)
        renderer.setRenderTarget(null)
        dirty = false
      }
      background.visible = false
      live.visible = true
      image.visible = true
      renderer.render(scene, camera)
    },
  }
}
