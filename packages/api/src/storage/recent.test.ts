import { describe, expect, test } from "bun:test"
import { documentImages, imageName, recentImagesOf } from "./recent"

const figure = (src: string) => ({ type: "figure", attrs: { src } })
const doc = (...content: unknown[]) => ({ type: "doc", content })
const at = (day: number) => new Date(2027, 0, day)

describe("recent images", () => {
  test("drops the id storage puts before a file name", () => {
    expect(imageName("https://cdn.test/workspaces/a/help/content/3f2b8c1e-1111-4222-8333-444455556666-board-view.png")).toBe("board-view.png")
    expect(imageName("https://cdn.test/my%20photo.jpg?w=2")).toBe("my photo.jpg")
    expect(imageName("https://cdn.test/50%.png")).toBe("50%.png")
    expect(imageName("https://cdn.test/")).toBe("Image")
  })

  test("finds nested pictures and skips videos and unsafe addresses", () => {
    const content = doc(
      { type: "details", content: [figure("https://cdn.test/a.png")] },
      { type: "youtube", attrs: { src: "https://youtube.com/x" } },
      figure("data:image/png;base64,AA"),
      { type: "figure", attrs: null },
      figure("https://cdn.test/b.png"),
    )
    expect(documentImages(content)).toEqual(["https://cdn.test/a.png", "https://cdn.test/b.png"])
  })

  test("newest document first, covers included, each picture once", () => {
    const images = recentImagesOf([
      { content: doc(figure("https://cdn.test/old.png"), figure("https://cdn.test/shared.png")), updatedAt: at(1) },
      { content: doc(figure("https://cdn.test/shared.png")), cover: "https://cdn.test/cover.png", updatedAt: at(2) },
    ])
    expect(images.map((image) => image.name)).toEqual(["cover.png", "shared.png", "old.png"])
  })

  test("stops at 24", () => {
    const many = Array.from({ length: 30 }, (_, i) => figure(`https://cdn.test/${i}.png`))
    expect(recentImagesOf([{ content: doc(...many), updatedAt: at(1) }])).toHaveLength(24)
  })
})
