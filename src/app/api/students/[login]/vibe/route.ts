import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { VibeFlag } from "@prisma/client";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ login: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { login } = await params;
  const { vibe, note } = await request.json();

  if (!Object.values(VibeFlag).includes(vibe)) {
    return NextResponse.json({ error: "Invalid vibe flag" }, { status: 400 });
  }

  const student = await prisma.student.findUnique({
    where: { login },
  });

  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const updatedStudent = await tx.student.update({
        where: { login },
        data: { vibe },
      });

      const tutorNote = await tx.tutorNote.create({
        data: {
          student_id: student.id,
          vibe,
          author: session.user.email as string,
          note: note || null,
        },
      });

      return { updatedStudent, tutorNote };
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("[Vibe Update Error]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
