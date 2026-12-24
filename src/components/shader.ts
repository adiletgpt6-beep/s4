/**
 * A program for the graphics chip. Where the phone can, it is compiled on the side and the page
 * goes on meanwhile: `ready` is asked before every picture and says undefined for "not yet".
 */
export function shader(gl: WebGLRenderingContext, vertex: string, fragment: string, corner: string) {
  const program = gl.createProgram()!,
    side = gl.getExtension("KHR_parallel_shader_compile");
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const part = gl.createShader(type)!;
    gl.shaderSource(part, source);
    gl.compileShader(part);
    gl.attachShader(program, part);
  }
  gl.bindAttribLocation(program, 0, corner);
  gl.linkProgram(program);
  let fine: boolean | undefined;
  return {
    program,
    ready() {
      if (fine === undefined && (!side || gl.getProgramParameter(program, side.COMPLETION_STATUS_KHR)))
        fine = !!gl.getProgramParameter(program, gl.LINK_STATUS);
      return fine;
    },
  };
}
