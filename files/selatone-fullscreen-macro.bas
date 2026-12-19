Attribute VB_Name = "SelaToneDesignedEntry"
Option Explicit

Private WasFullScreen As Boolean
Private WasFormulaBar As Boolean
Private WasHeadings As Boolean
Private WasGridlines As Boolean
Private HasSavedView As Boolean
Private SavedZoom As Variant

Public Sub SaveDesignedTransaction()
    Dim kind As String, branch As String, receipt As String, category As String
    Dim dt As Variant, tm As Variant, choices As Range, r As Long, i As Long, n As Long
    Dim itemRow(1 To 3) As Long, destination(1 To 3) As Long
    Dim gross(1 To 3) As Double, discPart(1 To 3) As Double, netPart(1 To 3) As Double, paidPart(1 To 3) As Double
    Dim total As Double, discount As Double, paid As Double, netTotal As Double
    Dim cumulative As Double, previous As Double, netCumulative As Double
    Dim invoiceId As String, seq As Long
    kind = Trim$(CStr(Entry.Range("A8").Value))
    branch = Trim$(CStr(Entry.Range("F8").Value))
    receipt = Trim$(CStr(Entry.Range("R17").Value))
    dt = Entry.Range("K8").Value: tm = Entry.Range("P8").Value
    If kind = CStr(Lists.Range("B1").Value) Then
        Set choices = Lists.Range("C1:C5")
    ElseIf kind = CStr(Lists.Range("B2").Value) Then
        Set choices = Lists.Range("D1:D5")
    Else
        MsgBox "Choose a transaction type.", vbExclamation: Exit Sub
    End If
    If Len(branch) = 0 Then MsgBox "Choose a branch.", vbExclamation: Exit Sub
    If IsError(Application.Match(branch, Lists.Range("A2:A6"), 0)) Then MsgBox "Choose a valid branch.", vbExclamation: Exit Sub
    If Len(CStr(dt)) = 0 Or Not IsDate(dt) Then MsgBox "Enter a valid date.", vbExclamation: Exit Sub
    If CDate(dt) < DateSerial(2000, 1, 1) Or CDate(dt) > DateSerial(2100, 12, 31) Then MsgBox "Date must be between 2000 and 2100.", vbExclamation: Exit Sub
    If Len(CStr(tm)) > 0 Then
        If Not IsDate(tm) And Not IsNumeric(tm) Then MsgBox "Enter a valid time or leave it blank.", vbExclamation: Exit Sub
        If IsNumeric(tm) Then
            If CDbl(tm) < 0 Or CDbl(tm) >= 1 Then MsgBox "Enter a valid time or leave it blank.", vbExclamation: Exit Sub
        End If
    End If
    For r = 12 To 14
        If Application.WorksheetFunction.CountA(Entry.Range("A" & r & ":H" & r)) > 0 Then
            category = Trim$(CStr(Entry.Range("A" & r).Value))
            If Len(category) = 0 Then MsgBox "Choose a category for every item.", vbExclamation: Exit Sub
            If IsError(Application.Match(category, choices, 0)) Then MsgBox "Choose categories matching the transaction type.", vbExclamation: Exit Sub
            If Not IsNumeric(Entry.Range("E" & r).Value) Or Not IsNumeric(Entry.Range("G" & r).Value) Then MsgBox "Enter quantity and unit price for every item.", vbExclamation: Exit Sub
            If CDbl(Entry.Range("E" & r).Value) <= 0 Or CDbl(Entry.Range("G" & r).Value) <= 0 Then MsgBox "Quantity and unit price must be positive.", vbExclamation: Exit Sub
            n = n + 1: itemRow(n) = r
            gross(n) = Application.WorksheetFunction.Round(CDbl(Entry.Range("E" & r).Value) * CDbl(Entry.Range("G" & r).Value), 2)
            If gross(n) <= 0 Then MsgBox "Each item total must be at least 0.01.", vbExclamation: Exit Sub
            total = total + gross(n)
        End If
    Next r
    If n = 0 Then MsgBox "Add at least one item.", vbExclamation: Exit Sub
    total = Application.WorksheetFunction.Round(total, 2)
    If Len(CStr(Entry.Range("D24").Value)) > 0 Then
        If Not IsNumeric(Entry.Range("D24").Value) Then MsgBox "Enter a valid discount.", vbExclamation: Exit Sub
        discount = Application.WorksheetFunction.Round(CDbl(Entry.Range("D24").Value), 2)
    End If
    If discount < 0 Or discount > total Then MsgBox "Discount must be between zero and the total.", vbExclamation: Exit Sub
    If Not IsNumeric(Entry.Range("G24").Value) Then MsgBox "Enter the actual amount paid.", vbExclamation: Exit Sub
    paid = Application.WorksheetFunction.Round(CDbl(Entry.Range("G24").Value), 2)
    netTotal = Application.WorksheetFunction.Round(total - discount, 2)
    If paid <= 0 Or paid > netTotal Then MsgBox "Amount paid must be positive and not exceed the total after discount.", vbExclamation: Exit Sub
    If kind = CStr(Lists.Range("B2").Value) Then
        If discount <> 0 Or paid <> total Then MsgBox "For expenses, enter no discount and pay the full total.", vbExclamation: Exit Sub
    End If
    Dim found As Long
    For r = 6 To 1005
        If Len(receipt) > 0 Then
            If StrComp(Trim$(CStr(Transactions.Cells(r, 7).Value)), receipt, vbTextCompare) = 0 Then MsgBox "This receipt number already exists.", vbExclamation: Exit Sub
        End If
        If found < n And Application.WorksheetFunction.CountA(Transactions.Range("A" & r & ":X" & r)) = 0 Then found = found + 1: destination(found) = r
    Next r
    If found < n Then MsgBox "Not enough free transaction rows (maximum 1000).", vbExclamation: Exit Sub
    invoiceId = Format$(Now, "yyyymmdd-hhnnss"): seq = 0
    Do While Application.WorksheetFunction.CountIf(Transactions.Range("H6:H1005"), invoiceId) > 0
        seq = seq + 1: invoiceId = Format$(Now, "yyyymmdd-hhnnss") & "-" & CStr(seq)
    Loop
    cumulative = 0: previous = 0
    For i = 1 To n
        cumulative = cumulative + gross(i)
        discPart(i) = Application.WorksheetFunction.Round(discount * cumulative / total, 2) - previous
        previous = previous + discPart(i)
        netPart(i) = Application.WorksheetFunction.Round(gross(i) - discPart(i), 2)
    Next i
    netCumulative = 0: previous = 0
    For i = 1 To n
        netCumulative = netCumulative + netPart(i)
        paidPart(i) = Application.WorksheetFunction.Round(paid * netCumulative / netTotal, 2) - previous
        previous = previous + paidPart(i)
    Next i
    For i = 1 To n
        r = itemRow(i)
        With Transactions
            .Cells(destination(i), 1).Value = kind
            .Cells(destination(i), 2).Value = CStr(Entry.Range("A" & r).Value)
            .Cells(destination(i), 3).Value = paidPart(i)
            .Cells(destination(i), 4).Value = CDate(dt)
            .Cells(destination(i), 5).Value = branch
            .Cells(destination(i), 6).NumberFormat = "@": .Cells(destination(i), 6).Value = CStr(Entry.Range("P22").Value)
            .Cells(destination(i), 7).NumberFormat = "@": .Cells(destination(i), 7).Value = receipt
            .Cells(destination(i), 8).NumberFormat = "@": .Cells(destination(i), 8).Value = invoiceId
            .Cells(destination(i), 9).NumberFormat = "@": .Cells(destination(i), 9).Value = CStr(Entry.Range("R13").Value)
            .Cells(destination(i), 10).NumberFormat = "@": .Cells(destination(i), 10).Value = CStr(Entry.Range("R15").Text)
            .Cells(destination(i), 11).NumberFormat = "@": .Cells(destination(i), 11).Value = CStr(Entry.Range("C" & r).Value)
            .Cells(destination(i), 13).Value = CDbl(Entry.Range("E" & r).Value)
            .Cells(destination(i), 14).Value = CDbl(Entry.Range("G" & r).Value)
            .Cells(destination(i), 15).Value = gross(i)
            .Cells(destination(i), 16).Value = discPart(i)
            .Cells(destination(i), 17).Value = netPart(i) - paidPart(i)
            .Cells(destination(i), 18).NumberFormat = "@": .Cells(destination(i), 18).Value = CStr(Entry.Range("M19").Value)
            .Cells(destination(i), 19).NumberFormat = "@": .Cells(destination(i), 19).Value = CStr(Entry.Range("R19").Value)
            .Cells(destination(i), 20).NumberFormat = "@": .Cells(destination(i), 20).Value = CStr(Entry.Range("M13").Value)
            .Cells(destination(i), 21).NumberFormat = "@": .Cells(destination(i), 21).Value = CStr(Entry.Range("M15").Value)
            .Cells(destination(i), 22).NumberFormat = "@": .Cells(destination(i), 22).Value = CStr(Entry.Range("M17").Value)
            .Cells(destination(i), 23).NumberFormat = "@": .Cells(destination(i), 23).Value = CStr(Entry.Range("R11").Text)
            .Cells(destination(i), 24).NumberFormat = "hh:mm": If Len(CStr(tm)) > 0 Then .Cells(destination(i), 24).Value = CDate(tm) Else .Cells(destination(i), 24).Value = Time
        End With
    Next i
    ClearDesignedForm
    Application.Calculate
    MsgBox "Transaction " & invoiceId & " added. Save the workbook to keep your changes.", vbInformation
End Sub

Public Sub ClearDesignedForm()
    Dim target As Variant, r As Long
    For Each target In Array("A8:E8", "F8:J8", "K8:O8", "P8:T8", "M11:O11", "M13:O13", "M15:O15", "M17:O17", "M19:O19", "R11:T11", "R13:T13", "R15:T15", "R17:T17", "R19:T19", "P22:T26", "D24:F25", "G24:J25")
        Entry.Range(CStr(target)).ClearContents
    Next target
    For r = 12 To 14
        Entry.Range("A" & r & ":B" & r).ClearContents
        Entry.Range("C" & r & ":D" & r).ClearContents
        Entry.Range("E" & r & ":F" & r).ClearContents
        Entry.Range("G" & r & ":H" & r).ClearContents
    Next r
End Sub

Public Sub FocusNextItem()
    Dim r As Long
    For r = 12 To 14
        If Application.WorksheetFunction.CountA(Entry.Range("A" & r & ":H" & r)) = 0 Then
            Entry.Range("A" & r).Select
            Exit Sub
        End If
    Next r
    MsgBox "Maximum 3 items per transaction.", vbInformation
End Sub

Public Sub ShowEntryFullScreen()
    On Error GoTo Failed
    Entry.Activate
    If Not HasSavedView Then
        WasFullScreen = Application.DisplayFullScreen
        WasFormulaBar = Application.DisplayFormulaBar
        WasHeadings = ActiveWindow.DisplayHeadings
        WasGridlines = ActiveWindow.DisplayGridlines
        SavedZoom = ActiveWindow.Zoom
        HasSavedView = True
    End If
    Application.DisplayFullScreen = True
    Application.DisplayFormulaBar = False
    ActiveWindow.DisplayHeadings = False
    ActiveWindow.DisplayGridlines = False
    Entry.Range("A1:T34").Select
    ActiveWindow.Zoom = True
    Entry.Range("A8").Select
    ActiveWindow.ScrollRow = 1
    ActiveWindow.ScrollColumn = 1
    Exit Sub
Failed:
    MsgBox "Unable to enter full screen. Please check Excel window settings.", vbExclamation
End Sub

Public Sub RestoreEntryWindow()
    On Error GoTo Failed
    Entry.Activate
    If HasSavedView Then
        Application.DisplayFullScreen = WasFullScreen
        Application.DisplayFormulaBar = WasFormulaBar
        ActiveWindow.DisplayHeadings = WasHeadings
        ActiveWindow.DisplayGridlines = WasGridlines
        ActiveWindow.Zoom = SavedZoom
        HasSavedView = False
    Else
        Application.DisplayFullScreen = False
        Application.DisplayFormulaBar = True
        ActiveWindow.DisplayHeadings = True
    End If
    Exit Sub
Failed:
    MsgBox "Unable to restore Excel window settings.", vbExclamation
End Sub
