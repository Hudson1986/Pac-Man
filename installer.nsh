!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "Microsoft Installer"
  !define MUI_WELCOMEPAGE_TEXT "Pac-Man spelletje voor Jacky van Pieter"
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW PacManWelcomeShow
  !insertmacro MUI_PAGE_WELCOME

  Function PacManWelcomeShow
    # Keep the original 12-point bold welcome-title font. Center both lines and inset the page from the left edge.
    System::Call "user32::GetWindowLong(p $mui.WelcomePage.Title, i -16) i .r0"
    IntOp $0 $0 & 0xFFFFFFFC
    IntOp $0 $0 | 1
    System::Call "user32::SetWindowLong(p $mui.WelcomePage.Title, i -16, i r0)"
    System::Call "user32::GetWindowLong(p $mui.WelcomePage.Text, i -16) i .r0"
    IntOp $0 $0 & 0xFFFFFFFC
    IntOp $0 $0 | 1
    System::Call "user32::SetWindowLong(p $mui.WelcomePage.Text, i -16, i r0)"

    Push $mui.WelcomePage.Image
    Push 0
    Call PacManShiftControlRight

    Push $mui.WelcomePage.Title
    Push 1
    Call PacManShiftControlRight

    Push $mui.WelcomePage.Text
    Push 1
    Call PacManShiftControlRight

    System::Call "user32::InvalidateRect(p $mui.WelcomePage.Title, p 0, i 1)"
    System::Call "user32::InvalidateRect(p $mui.WelcomePage.Text, p 0, i 1)"
  FunctionEnd

  Function PacManShiftControlRight
    Exch $1
    Exch
    Exch $0
    Push $2
    Push $3
    Push $4
    Push $5
    Push $6
    Push $7
    Push $8

    System::Call "*(i, i, i, i) p .r2"
    System::Call "user32::GetWindowRect(p r0, p r2)"
    System::Call "*$2(i .r3, i .r4, i .r5, i .r6)"
    System::Free $2
    IntOp $7 $5 - $3
    IntOp $8 $6 - $4

    System::Call "*(i r3, i r4) p .r2"
    System::Call "user32::ScreenToClient(p $mui.WelcomePage, p r2)"
    System::Call "*$2(i .r3, i .r4)"
    System::Free $2

    IntOp $3 $3 + 24
    IntCmp $1 0 pacman_shift_apply
      IntOp $7 $7 - 24
    pacman_shift_apply:
      System::Call "user32::SetWindowPos(p r0, p 0, i r3, i r4, i r7, i r8, i 4)"

    Pop $8
    Pop $7
    Pop $6
    Pop $5
    Pop $4
    Pop $3
    Pop $2
    Pop $0
    Pop $1
  FunctionEnd
!macroend
